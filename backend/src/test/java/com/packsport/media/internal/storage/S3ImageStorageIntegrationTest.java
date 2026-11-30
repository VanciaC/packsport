package com.packsport.media.internal.storage;

import com.packsport.RustFsContainer;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

import static org.assertj.core.api.Assertions.assertThat;

/** The S3 storage against RustFS, the S3-compatible server of docker-compose.yml. */
@Testcontainers
class S3ImageStorageIntegrationTest {

    @Container
    static final RustFsContainer RUSTFS = new RustFsContainer();

    private static S3Client s3;

    @BeforeAll
    static void connect() {
        s3 = S3Client.builder()
                .endpointOverride(URI.create(RUSTFS.endpoint()))
                .region(Region.US_EAST_1)
                .forcePathStyle(true)
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(RustFsContainer.ACCESS_KEY, RustFsContainer.SECRET_KEY)))
                .build();
    }

    @Test
    void createsItsBucketOnTheFirstWriteThenStoresReadsAndDeletes() {
        S3ImageStorage storage = new S3ImageStorage(s3, "images-crud", true);

        storage.put("profile_photo/a.jpg", new byte[] {1, 2, 3}, "image/jpeg");

        assertThat(storage.get("profile_photo/a.jpg")).hasValueSatisfying(bytes -> assertThat(bytes).containsExactly(1, 2, 3));
        assertThat(s3.headObject(r -> r.bucket("images-crud").key("profile_photo/a.jpg")).contentType())
                .isEqualTo("image/jpeg");

        storage.delete("profile_photo/a.jpg");

        assertThat(storage.get("profile_photo/a.jpg")).isEmpty();
    }

    @Test
    void anUnknownKeyIsEmptyEvenBeforeTheBucketExists() {
        S3ImageStorage storage = new S3ImageStorage(s3, "images-never-written", true);

        assertThat(storage.get("profile_photo/missing.jpg")).isEmpty();
        storage.delete("profile_photo/missing.jpg");
    }
}
