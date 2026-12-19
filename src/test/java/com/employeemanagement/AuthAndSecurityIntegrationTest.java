package com.employeemanagement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.employeemanagement.entity.Department;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.User;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.EmploymentType;
import com.employeemanagement.repository.AttendanceRepository;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.LeaveRequestRepository;
import com.employeemanagement.repository.NotificationRepository;
import com.employeemanagement.repository.PayrollRecordRepository;
import com.employeemanagement.repository.UserRepository;
import com.employeemanagement.service.JwtService;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private LeaveRequestRepository leaveRequestRepository;

    @Autowired
    private PayrollRecordRepository payrollRecordRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private Employee empOne;
    private Employee empTwo;

    @BeforeEach
    void setup() {
        notificationRepository.deleteAll();
        payrollRecordRepository.deleteAll();
        leaveRequestRepository.deleteAll();
        attendanceRepository.deleteAll();
        employeeRepository.deleteAll();
        departmentRepository.deleteAll();
        userRepository.deleteAll();

        Department eng = departmentRepository.save(Department.builder()
                .departmentName("Engineering")
                .departmentCode("ENG")
                .build());

        User empUser = userRepository.save(User.builder()
                .username("alice_emp")
                .fullName("Alice Employee")
                .email("alice@company.com")
                .password(passwordEncoder.encode("Password@123"))
                .role("EMPLOYEE")
                .enabled(true)
                .build());

        userRepository.save(User.builder()
                .username("hr_lead")
                .fullName("Henry HR")
                .email("henry@company.com")
                .password(passwordEncoder.encode("Password@123"))
                .role("HR")
                .enabled(true)
                .build());

        empOne = employeeRepository.save(Employee.builder()
                .firstName("Alice")
                .lastName("Employee")
                .email("alice@company.com")
                .designation("Software Engineer")
                .joiningDate(LocalDate.now().minusMonths(6))
                .salary(new BigDecimal("95000.00"))
                .employmentStatus(EmploymentStatus.ACTIVE)
                .employmentType(EmploymentType.FULL_TIME)
                .department(eng)
                .user(empUser)
                .build());

        empTwo = employeeRepository.save(Employee.builder()
                .firstName("Bob")
                .lastName("Colleague")
                .email("bob@company.com")
                .designation("Staff Engineer")
                .joiningDate(LocalDate.now().minusMonths(12))
                .salary(new BigDecimal("135000.00"))
                .employmentStatus(EmploymentStatus.ACTIVE)
                .employmentType(EmploymentType.FULL_TIME)
                .department(eng)
                .build());
    }

    @Test
    void registerLoginAndJwtLifecycleWorks() throws Exception {
        String registerPayload = """
                {
                  "fullName": "Carol Newhire",
                  "username": "carol_new",
                  "email": "carol@company.com",
                  "password": "StrongPassword@123"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("carol_new"))
                .andExpect(jsonPath("$.role").value("EMPLOYEE"));

        // Duplicate username returns 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isConflict());

        // Login succeeds and issues valid JWT
        String loginPayload = """
                {
                  "username": "carol_new",
                  "password": "StrongPassword@123"
                }
                """;
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        String token = loginJson.get("token").asText();
        assertThat(jwtService.isTokenValid(token, "carol_new")).isTrue();
        assertThat(jwtService.isTokenValid(token + "tampered", "carol_new")).isFalse();

        // Invalid password returns 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"carol_new\",\"password\":\"WrongPass\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rbacEnforcesEndpointAndSelfAccessRules() throws Exception {
        // Unauthenticated returns 401
        mockMvc.perform(get("/api/employees"))
                .andExpect(status().isUnauthorized());

        String empToken = loginAndGetToken("alice_emp", "Password@123");
        String hrToken = loginAndGetToken("hr_lead", "Password@123");

        // EMPLOYEE cannot list all employees or access admin users
        mockMvc.perform(get("/api/employees")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // EMPLOYEE CAN view own profile and departments
        mockMvc.perform(get("/api/employees/me")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alice@company.com"));

        mockMvc.perform(get("/api/departments")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk());

        // EMPLOYEE CANNOT view another employee's record
        mockMvc.perform(get("/api/employees/" + empTwo.getEmployeeId())
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // EMPLOYEE CAN view own ID
        mockMvc.perform(get("/api/employees/" + empOne.getEmployeeId())
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk());

        // HR CAN view both employees, but NOT /api/users (ADMIN only)
        mockMvc.perform(get("/api/employees/" + empTwo.getEmployeeId())
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Bob"));

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        String body = String.format("{\"username\":\"%s\",\"password\":\"%s\"}", username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
