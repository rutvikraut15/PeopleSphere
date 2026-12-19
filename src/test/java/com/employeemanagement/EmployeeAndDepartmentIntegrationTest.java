package com.employeemanagement;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

import com.employeemanagement.entity.User;
import com.employeemanagement.repository.AttendanceRepository;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.LeaveRequestRepository;
import com.employeemanagement.repository.NotificationRepository;
import com.employeemanagement.repository.PayrollRecordRepository;
import com.employeemanagement.repository.UserRepository;

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmployeeAndDepartmentIntegrationTest {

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

    private String adminToken;

    @BeforeEach
    void setup() throws Exception {
        notificationRepository.deleteAll();
        payrollRecordRepository.deleteAll();
        leaveRequestRepository.deleteAll();
        attendanceRepository.deleteAll();
        employeeRepository.deleteAll();
        departmentRepository.deleteAll();
        userRepository.deleteAll();

        userRepository.save(User.builder()
                .username("admin_test")
                .fullName("Admin User")
                .email("admin@company.com")
                .password(passwordEncoder.encode("Admin@12345"))
                .role("ADMIN")
                .enabled(true)
                .build());

        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin_test\",\"password\":\"Admin@12345\"}"))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void departmentAndEmployeeCrudSearchAndValidationWork() throws Exception {
        // Create department
        String deptPayload = """
                {
                  "departmentName": "Cloud Infrastructure",
                  "departmentCode": "INFRA",
                  "location": "Bengaluru HQ",
                  "description": "Cloud engineering and SRE"
                }
                """;
        MvcResult deptRes = mockMvc.perform(post("/api/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(deptPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.departmentName").value("Cloud Infrastructure"))
                .andReturn();

        long deptId = objectMapper.readTree(deptRes.getResponse().getContentAsString()).get("departmentId").asLong();

        // Duplicate department returns 409
        mockMvc.perform(post("/api/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(deptPayload))
                .andExpect(status().isConflict());

        // Invalid employee payload returns 400 with fieldErrors
        mockMvc.perform(post("/api/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "",
                                  "lastName": "Doe",
                                  "email": "not-an-email",
                                  "designation": "Engineer",
                                  "joiningDate": "2026-01-15",
                                  "salary": -500,
                                  "departmentId": %d
                                }
                                """.formatted(deptId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.firstName").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.salary").isNotEmpty());

        // Missing department returns 404
        mockMvc.perform(post("/api/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "John",
                                  "lastName": "Doe",
                                  "email": "john.doe@company.com",
                                  "designation": "Staff Engineer",
                                  "joiningDate": "2026-01-15",
                                  "salary": 120000,
                                  "departmentId": 999999
                                }
                                """))
                .andExpect(status().isNotFound());

        // Valid employee creation returns 201
        MvcResult empRes = mockMvc.perform(post("/api/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "John",
                                  "lastName": "Doe",
                                  "email": "john.doe@company.com",
                                  "phone": "+91 9876543210",
                                  "designation": "Staff Engineer",
                                  "joiningDate": "2026-01-15",
                                  "salary": 120000.00,
                                  "departmentId": %d
                                }
                                """.formatted(deptId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeCode").isNotEmpty())
                .andExpect(jsonPath("$.departmentName").value("Cloud Infrastructure"))
                .andReturn();

        long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).get("employeeId").asLong();

        // Duplicate employee email returns 409
        mockMvc.perform(post("/api/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Johnny",
                                  "lastName": "Doe",
                                  "email": "john.doe@company.com",
                                  "designation": "Engineer",
                                  "joiningDate": "2026-01-15",
                                  "salary": 90000,
                                  "departmentId": %d
                                }
                                """.formatted(deptId)))
                .andExpect(status().isConflict());

        // Cannot delete department with assigned employee
        mockMvc.perform(delete("/api/departments/" + deptId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Search and pagination work
        mockMvc.perform(get("/api/employees/search")
                        .param("query", "John")
                        .param("departmentId", String.valueOf(deptId))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].email").value("john.doe@company.com"));

        // Update employee
        mockMvc.perform(put("/api/employees/" + empId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "John",
                                  "lastName": "Doe",
                                  "email": "john.doe@company.com",
                                  "designation": "Principal Engineer",
                                  "joiningDate": "2026-01-15",
                                  "salary": 145000.00,
                                  "departmentId": %d
                                }
                                """.formatted(deptId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.designation").value("Principal Engineer"));

        // Export CSV
        mockMvc.perform(get("/api/employees/export")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("john.doe@company.com")));

        // Delete employee, then delete now-empty department
        mockMvc.perform(delete("/api/employees/" + empId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/departments/" + deptId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }
}
