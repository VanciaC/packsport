package com.packsport;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	@Bean
	@ServiceConnection
	public PostgreSQLContainer postgresContainer() {
		return new PostgreSQLContainer(DockerImageName.parse("postgres:17"));
	}

	/**
	 * Images go to a throwaway folder, not to backend/var/images: for tests, and for
	 * `make api-fresh`, whose throwaway database would not know older images anyway.
	 */
	@Bean
	DynamicPropertyRegistrar imageStorageFolder() {
		return registry -> {
			try {
				String folder = Files.createTempDirectory("packsport-images").toString();
				registry.add("packsport.storage.type", () -> "local");
				registry.add("packsport.storage.local-dir", () -> folder);
			} catch (IOException e) {
				throw new UncheckedIOException(e);
			}
		};
	}

}
