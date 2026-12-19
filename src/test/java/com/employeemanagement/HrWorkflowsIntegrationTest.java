package com.employeemanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HrWorkflowsIntegrationTest {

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

    private String empToken;
    private String hrToken;
    private Employee emp;
    private Employee otherEmp;

    @BeforeEach
    void setup() throws Exception {
        notificationRepository.deleteAll();
        payrollRecordRepository.deleteAll();
        leaveRequestRepository.deleteAll();
        attendanceRepository.deleteAll();
        employeeRepository.deleteAll();
        departmentRepository.deleteAll();
        userRepository.deleteAll();

        Department dept = departmentRepository.save(Department.builder()
                .departmentName("Product")
                .departmentCode("PROD")
                .build());

        User empUser = userRepository.save(User.builder()
                .username("dev_user")
                .fullName("Dev User")
                .email("dev@company.com")
                .password(passwordEncoder.encode("Password@123"))
                .role("EMPLOYEE")
                .enabled(true)
                .build());

        userRepository.save(User.builder()
                .username("hr_admin")
                .fullName("HR Admin")
                .email("hr@company.com")
                .password(passwordEncoder.encode("Password@123"))
                .role("HR")
                .enabled(true)
                .build());

        emp = employeeRepository.save(Employee.builder()
                .firstName("Dev")
                .lastName("User")
                .email("dev@company.com")
                .designation("Product Engineer")
                .joiningDate(LocalDate.now().minusMonths(4))
                .salary(new BigDecimal("100000.00"))
                .employmentStatus(EmploymentStatus.ACTIVE)
                .employmentType(EmploymentType.FULL_TIME)
                .department(dept)
                .user(empUser)
                .build());

        otherEmp = employeeRepository.save(Employee.builder()
                .firstName("Other")
                .lastName("Person")
                .email("other@company.com")
                .designation("Designer")
                .joiningDate(LocalDate.now().minusMonths(6))
                .salary(new BigDecimal("85000.00"))
                .employmentStatus(EmploymentStatus.ACTIVE)
                .employmentType(EmploymentType.FULL_TIME)
                .department(dept)
                .build());

        empToken = login("dev_user", "Password@123");
        hrToken = login("hr_admin", "Password@123");
    }

    @Test
    void attendanceCheckInOutPreventsDuplicatesAndInvalidCheckout() throws Exception {
        // Cannot check out before checking in
        mockMvc.perform(post("/api/attendance/check-out")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // Check in succeeds
        mockMvc.perform(post("/api/attendance/check-in")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notes\":\"Morning shift\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeId").value(emp.getEmployeeId()));

        // Duplicate check-in fails with 409
        mockMvc.perform(post("/api/attendance/check-in")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict());

        // Check out succeeds and calculates work hours
        mockMvc.perform(post("/api/attendance/check-out")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkOutTime").isNotEmpty())
                .andExpect(jsonPath("$.workHours").isNumber());

        // Monthly summary reflects record
        mockMvc.perform(get("/api/attendance/summary")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDays").value(1));
    }

    @Test
    void leaveWorkflowAndNotificationsWorkWithRbac() throws Exception {
        LocalDate start = LocalDate.now().plusDays(2);
        LocalDate end = start.plusDays(2);

        String leavePayload = """
                {
                  "leaveType": "ANNUAL",
                  "startDate": "%s",
                  "endDate": "%s",
                  "reason": "Family vacation trip"
                }
                """.formatted(start, end);

        MvcResult leaveRes = mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(leavePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalDays").value(3))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();

        long leaveId = objectMapper.readTree(leaveRes.getResponse().getContentAsString()).get("leaveId").asLong();

        // Overlapping leave is rejected
        mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(leavePayload))
                .andExpect(status().isBadRequest());

        // Employee cannot approve their own leave
        mockMvc.perform(put("/api/leaves/" + leaveId + "/approve")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // HR approves leave
        mockMvc.perform(put("/api/leaves/" + leaveId + "/approve")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewComment\":\"Enjoy your break\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // Employee receives notification
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));
    }

    @Test
    void payrollPermissionsProtectOtherEmployeePayslips() throws Exception {
        // HR generates batch payroll for current month
        LocalDate now = LocalDate.now();
        mockMvc.perform(post("/api/payroll/generate-batch")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"payYear\":" + now.getYear() + ",\"payMonth\":" + now.getMonthValue() + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(2));

        // Employee sees only their own payslip
        mockMvc.perform(get("/api/payroll")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].employeeId").value(emp.getEmployeeId()));

        // Employee cannot query another employee's payroll
        mockMvc.perform(get("/api/payroll")
                        .param("employeeId", String.valueOf(otherEmp.getEmployeeId()))
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // Dashboard summary loads cleanly
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEmployees").value(2))
                .andExpect(jsonPath("$.totalDepartments").value(1));
    }

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
