package com.devtoolkit.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import com.devtoolkit.support.IntegrationTest;

/** Checks the Flyway migrations against a real PostgreSQL. Each test rolls back its changes. */
@IntegrationTest
@Transactional
class DatabaseSchemaTests {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void runsOnPostgreSql17() {
		String version = jdbc.queryForObject("SHOW server_version", String.class);
		assertThat(version).startsWith("17.");
	}

	@Test
	void appliesEveryMigrationSuccessfully() {
		List<Map<String, Object>> history = jdbc.queryForList(
				"SELECT version, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank");
		assertThat(history).extracting(row -> row.get("version")).containsExactly("1", "2");
		assertThat(history).allSatisfy(row -> assertThat(row.get("success")).isEqualTo(true));
	}

	@Test
	void createsTheAccountAndSessionTables() {
		List<String> tables = jdbc.queryForList(
				"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'", String.class);
		assertThat(tables).contains("users", "plans", "subscriptions", "entitlements", "spring_session",
				"spring_session_attributes");
	}

	@Test
	void seedsOnlyTheFreePlan() {
		List<Map<String, Object>> plans = jdbc.queryForList("SELECT code, price_minor, billing_interval, active FROM plans");
		assertThat(plans).hasSize(1);
		assertThat(plans.get(0)).containsEntry("code", "FREE")
			.containsEntry("price_minor", 0L)
			.containsEntry("billing_interval", "NONE")
			.containsEntry("active", true);
	}

	@Test
	void rejectsADuplicateEmailEvenWithDifferentCase() {
		insertUser("ada@example.com");
		assertThatThrownBy(() -> insertUser("ADA@Example.com")).isInstanceOf(DataIntegrityViolationException.class);
	}

	// One violation per test: PostgreSQL aborts the rest of a transaction after an error.
	@Test
	void rejectsAnUnknownUserStatus() {
		assertThatThrownBy(() -> jdbc.update(
				"INSERT INTO users (id, email, password_hash, status) VALUES (?, 'x@example.com', 'h', 'SUSPENDED')",
				UUID.randomUUID()))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void rejectsANegativePrice() {
		assertThatThrownBy(() -> jdbc.update(
				"INSERT INTO plans (id, code, display_name, billing_interval, price_minor, currency) VALUES (?, 'BAD', 'Bad', 'MONTH', -1, 'USD')",
				UUID.randomUUID()))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void allowsOnlyOneRowPerProviderSubscription() {
		UUID user = insertUser("grace@example.com");
		UUID plan = jdbc.queryForObject("SELECT id FROM plans WHERE code = 'FREE'", UUID.class);
		String sql = "INSERT INTO subscriptions (id, user_id, plan_id, provider, provider_subscription_id, status) "
				+ "VALUES (?, ?, ?, 'STRIPE', 'sub_123', 'ACTIVE')";
		jdbc.update(sql, UUID.randomUUID(), user, plan);
		assertThatThrownBy(() -> jdbc.update(sql, UUID.randomUUID(), user, plan))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void deletesAUsersEntitlementsWithTheUser() {
		UUID user = insertUser("linus@example.com");
		jdbc.update("INSERT INTO entitlements (id, user_id, feature_code) VALUES (?, ?, 'json-compare')", UUID.randomUUID(), user);
		jdbc.update("DELETE FROM users WHERE id = ?", user);
		assertThat(jdbc.queryForObject("SELECT count(*) FROM entitlements WHERE user_id = ?", Integer.class, user)).isZero();
	}

	private UUID insertUser(String email) {
		UUID id = UUID.randomUUID();
		jdbc.update("INSERT INTO users (id, email, password_hash) VALUES (?, ?, 'not-a-real-hash')", id, email);
		return id;
	}
}
