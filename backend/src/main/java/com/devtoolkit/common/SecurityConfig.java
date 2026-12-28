package com.devtoolkit.common;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/**
 * Baseline security: only the health endpoint is public. Everything else is denied
 * until authentication is implemented in Task 9.
 */
@Configuration
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
			.authorizeHttpRequests(auth -> auth
				.requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
				.anyRequest().denyAll())
			// API semantics: unauthenticated requests get 401, not a login redirect or 403.
			.exceptionHandling(ex -> ex
				.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
			// Do not store rejected requests in the session.
			.requestCache(cache -> cache.disable())
			.csrf(csrf -> csrf.ignoringRequestMatchers("/actuator/**"));
		return http.build();
	}
}
