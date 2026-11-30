package com.packsport.media.internal.storage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;

import java.net.URI;

/** Picks the image storage from {@code packsport.storage.type}. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(StorageProperties.class)
class StorageConfig {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    @Bean
    ImageStorage imageStorage(StorageProperties properties) {
        return switch (properties.type()) {
            case "local" -> {
                log.info("Images stored in the folder {}", properties.localDir().toAbsolutePath().normalize());
                yield new LocalImageStorage(properties.localDir());
            }
            case "s3" -> {
                StorageProperties.S3 s3 = properties.s3();
                log.info("Images stored in the S3 bucket {} ({})", s3.bucket(),
                        isBlank(s3.endpoint()) ? "AWS" : s3.endpoint());
                yield new S3ImageStorage(s3Client(s3), s3.bucket(), s3.createBucket());
            }
            default -> throw new IllegalStateException(
                    "packsport.storage.type must be local or s3, got " + properties.type());
        };
    }

    private static S3Client s3Client(StorageProperties.S3 s3) {
        S3ClientBuilder builder = S3Client.builder()
                .region(Region.of(s3.region()))
                .forcePathStyle(s3.pathStyle());
        if (!isBlank(s3.endpoint())) {
            builder.endpointOverride(URI.create(s3.endpoint()));
        }
        // No keys in the configuration: on AWS, the server's own role (the default chain).
        builder.credentialsProvider(isBlank(s3.accessKey())
                ? DefaultCredentialsProvider.builder().build()
                : StaticCredentialsProvider.create(AwsBasicCredentials.create(s3.accessKey(), s3.secretKey())));
        return builder.build();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
