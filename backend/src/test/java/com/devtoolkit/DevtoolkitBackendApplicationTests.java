package com.devtoolkit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import com.devtoolkit.support.IntegrationTest;

@IntegrationTest
class DevtoolkitBackendApplicationTests {

	@Autowired
	MockMvc mockMvc;

	@Test
	void contextLoads() {
	}

	@Test
	void healthEndpointIsPublicAndReportsUp() throws Exception {
		mockMvc.perform(get("/actuator/health"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.status").value("UP"))
			// show-details: never, so the database and disk checks are not revealed.
			.andExpect(jsonPath("$.components").doesNotExist());
	}

	@Test
	void otherEndpointsAreDeniedByDefault() throws Exception {
		mockMvc.perform(get("/api/v1/anything"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void nonHealthActuatorEndpointsAreNotExposed() throws Exception {
		mockMvc.perform(get("/actuator/env"))
			.andExpect(status().isUnauthorized());
	}
}
