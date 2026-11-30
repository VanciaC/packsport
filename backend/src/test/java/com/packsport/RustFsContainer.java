package com.packsport;

import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;

/**
 * RustFS, the S3-compatible server of docker-compose.yml (#92), for tests and `make api-fresh`.
 * Same image and keys as docker compose.
 */
public class RustFsContainer extends GenericContainer<RustFsContainer> {

    public static final String ACCESS_KEY = "packsport";
    public static final String SECRET_KEY = "packsport-dev-secret";
    private static final int S3_PORT = 9000;

    public RustFsContainer() {
        super("rustfs/rustfs:1.0.7");
        withCommand("/data");
        withEnv("RUSTFS_ACCESS_KEY", ACCESS_KEY);
        withEnv("RUSTFS_SECRET_KEY", SECRET_KEY);
        withExposedPorts(S3_PORT);
        waitingFor(Wait.forHttp("/health").forPort(S3_PORT).forStatusCode(200));
    }

    /** {@code http://localhost:<mapped port>}: the S3 endpoint for the AWS SDK. */
    public String endpoint() {
        return "http://" + getHost() + ":" + getMappedPort(S3_PORT);
    }
}
