package com.employeemanagement.config;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.entity.Department;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.User;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.EmploymentType;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.UserRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:false}")
    private boolean seedEnabled;

    @Value("${app.seed.admin-password:}")
    private String adminPassword;

    @Value("${app.seed.hr-password:}")
    private String hrPassword;

    @Value("${app.seed.employee-password:}")
    private String employeePassword;

    public DataInitializer(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            EmployeeRepository employeeRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }

        seedUserIfConfigured("admin", "Elena Vance", "admin@nexus-hrms.io", adminPassword, "ADMIN");
        seedUserIfConfigured("hr_manager", "Marcus Sterling", "hr@nexus-hrms.io", hrPassword, "HR");
        User demoEmployeeUser = seedUserIfConfigured(
                "employee_demo", "Aarav Sharma", "aarav.sharma@nexus-hrms.io", employeePassword, "EMPLOYEE");

        if (departmentRepository.count() == 0 && employeeRepository.count() == 0) {
            log.info("Database has no departments or employees yet. Seeding initial enterprise sample dataset.");
            Department engineering = departmentRepository.save(Department.builder()
                    .departmentName("Platform Engineering")
                    .departmentCode("ENG")
                    .location("Bengaluru HQ")
                    .description("Core cloud infrastructure, backend APIs, and distributed systems.")
                    .build());
            Department product = departmentRepository.save(Department.builder()
                    .departmentName("Product & Design")
                    .departmentCode("PROD")
                    .location("Mumbai Studio")
                    .description("Product strategy, enterprise UX design, and customer research.")
                    .build());
            Department peopleOps = departmentRepository.save(Department.builder()
                    .departmentName("People Operations")
                    .departmentCode("POPS")
                    .location("Bengaluru HQ")
                    .description("Talent acquisition, employee experience, and compliance.")
                    .build());
            Department finance = departmentRepository.save(Department.builder()
                    .departmentName("Finance & Payroll")
                    .departmentCode("FIN")
                    .location("Pune Hub")
                    .description("Corporate finance, compensation planning, and audit operations.")
                    .build());

            List<Employee> sampleEmployees = List.of(
                    Employee.builder()
                            .firstName("Aarav")
                            .lastName("Sharma")
                            .email("aarav.sharma@nexus-hrms.io")
                            .phone("+91 98201 44102")
                            .designation("Staff Software Engineer")
                            .joiningDate(LocalDate.now().minusMonths(14))
                            .salary(new BigDecimal("145000.00"))
                            .employmentStatus(EmploymentStatus.ACTIVE)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Bengaluru HQ")
                            .department(engineering)
                            .user(demoEmployeeUser)
                            .build(),
                    Employee.builder()
                            .firstName("Priya")
                            .lastName("Nair")
                            .email("priya.nair@nexus-hrms.io")
                            .phone("+91 98201 44103")
                            .designation("Principal Product Designer")
                            .joiningDate(LocalDate.now().minusMonths(9))
                            .salary(new BigDecimal("132000.00"))
                            .employmentStatus(EmploymentStatus.ACTIVE)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Mumbai Studio")
                            .department(product)
                            .build(),
                    Employee.builder()
                            .firstName("Rohan")
                            .lastName("Mehta")
                            .email("rohan.mehta@nexus-hrms.io")
                            .phone("+91 98201 44104")
                            .designation("Senior Java Architect")
                            .joiningDate(LocalDate.now().minusMonths(5))
                            .salary(new BigDecimal("152000.00"))
                            .employmentStatus(EmploymentStatus.ACTIVE)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Bengaluru HQ")
                            .department(engineering)
                            .build(),
                    Employee.builder()
                            .firstName("Ananya")
                            .lastName("Desai")
                            .email("ananya.desai@nexus-hrms.io")
                            .phone("+91 98201 44105")
                            .designation("HR Business Partner")
                            .joiningDate(LocalDate.now().minusMonths(3))
                            .salary(new BigDecimal("96000.00"))
                            .employmentStatus(EmploymentStatus.ACTIVE)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Bengaluru HQ")
                            .department(peopleOps)
                            .build(),
                    Employee.builder()
                            .firstName("Vikram")
                            .lastName("Kapoor")
                            .email("vikram.kapoor@nexus-hrms.io")
                            .phone("+91 98201 44106")
                            .designation("Compensation Analyst")
                            .joiningDate(LocalDate.now().minusDays(18))
                            .salary(new BigDecimal("92000.00"))
                            .employmentStatus(EmploymentStatus.PROBATION)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Pune Hub")
                            .department(finance)
                            .build(),
                    Employee.builder()
                            .firstName("Meera")
                            .lastName("Iyer")
                            .email("meera.iyer@nexus-hrms.io")
                            .phone("+91 98201 44107")
                            .designation("Cloud Security Engineer")
                            .joiningDate(LocalDate.now().minusDays(9))
                            .salary(new BigDecimal("128000.00"))
                            .employmentStatus(EmploymentStatus.ACTIVE)
                            .employmentType(EmploymentType.FULL_TIME)
                            .workLocation("Remote")
                            .department(engineering)
                            .build()
            );

            for (Employee emp : sampleEmployees) {
                Employee saved = employeeRepository.save(emp);
                saved.setEmployeeCode(String.format("EMP-%04d", saved.getEmployeeId()));
                employeeRepository.save(saved);
            }
        }
    }

    private User seedUserIfConfigured(
            String username,
            String fullName,
            String email,
            String rawPassword,
            String role) {
        if (rawPassword == null || rawPassword.isBlank()) {
            return userRepository.findByUsernameIgnoreCase(username).orElse(null);
        }
        return userRepository.findByUsernameIgnoreCase(username)
                .orElseGet(() -> {
                    log.info("Bootstrapping {} account '{}'", role, username);
                    return userRepository.save(User.builder()
                            .username(username)
                            .fullName(fullName)
                            .email(email)
                            .password(passwordEncoder.encode(rawPassword))
                            .role(role)
                            .enabled(Boolean.TRUE)
                            .build());
                });
    }
}
