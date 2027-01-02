package com.devtoolkit;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import javax.sql.DataSource;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

/**
 * Runs the backend locally against an embedded PostgreSQL whose data survives restarts:
 * {@code ./mvnw spring-boot:test-run}. Data lives in backend/.dev-data/postgres (ignored by git);
 * delete that folder to start from an empty database.
 * This class is on the test classpath only, so it is never part of the production jar.
 */
public class TestDevtoolkitBackendApplication {

	/** Fixed port so a database tool can connect: jdbc:postgresql://localhost:54329/postgres, user postgres. */
	static final int DEV_DB_PORT = 54329;

	public static void main(String[] args) {
		SpringApplication.from(DevtoolkitBackendApplication::main)
			.with(DevDatabaseConfig.class)
			.run(args);
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class DevDatabaseConfig {

		@Bean(destroyMethod = "close")
		EmbeddedPostgres devPostgres() {
			try {
				return EmbeddedPostgres.builder()
					.setDataDirectory(Path.of(".dev-data", "postgres"))
					.setCleanDataDirectory(false)
					.setPort(DEV_DB_PORT)
					.start();
			}
			catch (IOException e) {
				throw new UncheckedIOException("Could not start the development database", e);
			}
		}

		@Bean
		DataSource dataSource(EmbeddedPostgres devPostgres) {
			return devPostgres.getPostgresDatabase();
		}
	}
}
