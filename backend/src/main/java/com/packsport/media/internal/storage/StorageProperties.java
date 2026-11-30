package com.packsport.media.internal.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.file.Path;

/**
 * {@code packsport.storage.*} in application.yml.
 *
 * @param type     {@code local} (a folder, no extra service) or {@code s3}
 * @param localDir folder of the local storage, created if missing
 * @param s3       the bucket, for {@code s3}
 */
@ConfigurationProperties("packsport.storage")
public record StorageProperties(String type, Path localDir, S3 s3) {

    /**
     * @param endpoint     empty for AWS itself; {@code http://localhost:9000} for RustFS
     * @param pathStyle    {@code bucket} in the path rather than the host name: what RustFS expects
     * @param createBucket create the bucket at first use if missing: for local services only,
     *                     production buckets are created with the infrastructure (#71)
     */
    public record S3(
            String endpoint,
            String region,
            String bucket,
            String accessKey,
            String secretKey,
            boolean pathStyle,
            boolean createBucket) {
    }
}
