package com.iskoeats.backend;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.iskoeats.backend.account.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

// Verifies the secured account-creation and role-based login flow with an isolated H2 database.
@SpringBootTest(
        properties = {
            "spring.datasource.url=jdbc:h2:mem:iskoeats;MODE=MySQL;DB_CLOSE_DELAY=-1",
            "spring.datasource.username=sa",
            "spring.datasource.password=",
            "spring.datasource.driver-class-name=org.h2.Driver",
            "spring.sql.init.mode=never",
            "spring.jpa.hibernate.ddl-auto=create-drop",
            "iskoeats.admin.name=Test Admin",
            "iskoeats.admin.email=admin@test.local",
            "iskoeats.admin.password=TestAdmin1!"
        })
@AutoConfigureMockMvc
class IskoeatsBackendApplicationTests {
    @Autowired private MockMvc mockMvc;

    @Autowired private UserAccountRepository accounts;

    @Autowired private PasswordEncoder passwordEncoder;

    // Confirm only admins can create customers and that the saved customer can log in.
    @Test
    void adminCanCreateCustomerAndCustomerCanAuthenticateWithTheirRole() throws Exception {
        mockMvc.perform(get("/api/admin/customers")).andExpect(status().isUnauthorized());

        MvcResult adminLogin = login("admin@test.local", "TestAdmin1!", null);
        MockHttpSession adminSession =
                (MockHttpSession) adminLogin.getRequest().getSession(false);
        assertNotNull(adminSession);

        Cookie adminCsrf = csrfCookie(adminSession);
        mockMvc.perform(
                        post("/api/admin/customers")
                                .session(adminSession)
                                .cookie(adminCsrf)
                                .header("X-XSRF-TOKEN", adminCsrf.getValue())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "name": "Test Customer",
                                          "email": "customer@test.local",
                                          "password": "CustomerPass1!",
                                          "studentNumber": "S-1001"
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.status").value("Approved"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.password").doesNotExist());

        var savedCustomer =
                accounts.findByEmailIgnoreCase("customer@test.local").orElseThrow();
        assertTrue(passwordEncoder.matches("CustomerPass1!", savedCustomer.getPasswordHash()));

        MvcResult customerLogin = login("customer@test.local", "CustomerPass1!", adminSession);
        assertTrue(
                customerLogin
                        .getResponse()
                        .getContentAsString()
                        .contains("\"role\":\"CUSTOMER\""));
        MockHttpSession customerSession =
                (MockHttpSession) customerLogin.getRequest().getSession(false);
        assertNotNull(customerSession);
        mockMvc.perform(get("/api/auth/me").session(customerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Customer"))
                .andExpect(jsonPath("$.role").value("CUSTOMER"));

        accounts.delete(savedCustomer);
        mockMvc.perform(get("/api/auth/me").session(customerSession))
                .andExpect(status().isUnauthorized());
    }

    // Log in through the CSRF-protected endpoint and return its mock request result.
    private MvcResult login(String email, String password, MockHttpSession session)
            throws Exception {
        Cookie csrfCookie = csrfCookie(session);
        var request =
                post("/api/auth/login")
                        .cookie(csrfCookie)
                        .header("X-XSRF-TOKEN", csrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", password);
        if (session != null) {
            request.session(session);
        }
        return mockMvc.perform(request)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").exists())
                .andReturn();
    }

    // Request a CSRF cookie for the session used by a state-changing test request.
    private Cookie csrfCookie(MockHttpSession session) throws Exception {
        var request = get("/api/auth/csrf");
        if (session != null) {
            request.session(session);
        }
        Cookie cookie =
                mockMvc.perform(request)
                        .andExpect(status().isOk())
                        .andReturn()
                        .getResponse()
                        .getCookie("XSRF-TOKEN");
        assertNotNull(cookie);
        return cookie;
    }
}
