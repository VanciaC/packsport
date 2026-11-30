package com.packsport.media.internal.storage;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

import java.util.Optional;

/**
 * Files in an S3 bucket: AWS once deployed (#71), RustFS locally (docker-compose.yml), any
 * S3-compatible service in between (`packsport.storage.type: s3`).
 */
public class S3ImageStorage implements ImageStorage {

    private final S3Client s3;
    private final String bucket;
    private final boolean createBucket;
    private volatile boolean bucketChecked;

    public S3ImageStorage(S3Client s3, String bucket, boolean createBucket) {
        this.s3 = s3;
        this.bucket = bucket;
        this.createBucket = createBucket;
    }

    @Override
    public void put(String key, byte[] content, String contentType) {
        ensureBucket();
        s3.putObject(request -> request.bucket(bucket).key(key).contentType(contentType),
                RequestBody.fromBytes(content));
    }

    @Override
    public Optional<byte[]> get(String key) {
        try {
            return Optional.of(s3.getObjectAsBytes(request -> request.bucket(bucket).key(key)).asByteArray());
        } catch (NoSuchKeyException | NoSuchBucketException e) {
            return Optional.empty();
        }
    }

    @Override
    public void delete(String key) {
        try {
            // S3 answers success for a key that does not exist.
            s3.deleteObject(request -> request.bucket(bucket).key(key));
        } catch (NoSuchBucketException e) {
            // Nothing was ever stored.
        }
    }

    /**
     * Creates the bucket on the first write when allowed (local RustFS), rather than at startup:
     * the API then starts even if the storage service is not up yet.
     */
    private void ensureBucket() {
        if (bucketChecked || !createBucket) {
            return;
        }
        synchronized (this) {
            if (bucketChecked) {
                return;
            }
            try {
                s3.headBucket(request -> request.bucket(bucket));
            } catch (NoSuchBucketException e) {
                s3.createBucket(request -> request.bucket(bucket));
            } catch (S3Exception e) {
                if (e.statusCode() != 404) {
                    throw e;
                }
                s3.createBucket(request -> request.bucket(bucket));
            }
            bucketChecked = true;
        }
    }
}
