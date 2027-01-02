package com.devtoolkit.support;

import java.io.IOException;
import java.io.UncheckedIOException;
import javax.sql.DataSource;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

/**
 * Supplies a real PostgreSQL 17 DataSource for tests, without Docker or an installed database
 * (docs/adr/0001-embedded-postgres.md). The server starts once per JVM and is shared by every
 * Spring test context; Flyway migrates it on first use. It stops when the JVM exits.
 */
@TestConfiguration(proxyBeanMethods = false)
public class EmbeddedPostgresConfig {

	private static volatile EmbeddedPostgres server;

	static EmbeddedPostgres server() {
		if (server == null) {
			synchronized (EmbeddedPostgresConfig.class) {
				if (server == null) {
					try {
						EmbeddedPostgres started = EmbeddedPostgres.builder().start();
						Runtime.getRuntime().addShutdownHook(new Thread(() -> {
							try {
								started.close();
							}
							catch (IOException ignored) {
								// The JVM is exiting; the temporary data directory is removed with it.
							}
						}, "embedded-postgres-shutdown"));
						server = started;
					}
					catch (IOException e) {
						throw new UncheckedIOException("Could not start embedded PostgreSQL", e);
					}
				}
			}
		}
		return server;
	}

	@Bean
	DataSource dataSource() {
		return server().getPostgresDatabase();
	}
}
