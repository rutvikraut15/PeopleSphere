package com.employeemanagement.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.EmployeeRequest;
import com.employeemanagement.dto.EmployeeResponse;
import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.entity.Department;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.User;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.EmploymentType;
import com.employeemanagement.entity.enums.NotificationType;
import com.employeemanagement.exception.DuplicateResourceException;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.AttendanceRepository;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.LeaveRequestRepository;
import com.employeemanagement.repository.PayrollRecordRepository;
import com.employeemanagement.repository.UserRepository;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.security.UserPrincipal;

import jakarta.persistence.criteria.Predicate;

@Service
public class EmployeeService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "employeeId", "firstName", "lastName", "email",
            "designation", "joiningDate", "salary", "employmentStatus", "createdAt"
    );

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PayrollRecordRepository payrollRecordRepository;
    private final NotificationService notificationService;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            AttendanceRepository attendanceRepository,
            LeaveRequestRepository leaveRequestRepository,
            PayrollRecordRepository payrollRecordRepository,
            NotificationService notificationService) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.attendanceRepository = attendanceRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.payrollRecordRepository = payrollRecordRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public EmployeeResponse addEmployee(EmployeeRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (employeeRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An employee with email '" + normalizedEmail + "' already exists.");
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + request.getDepartmentId()));

        User linkedUser = resolveLinkedUser(request.getUserId(), normalizedEmail);

        Employee employee = Employee.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(normalizedEmail)
                .phone(trimOrNull(request.getPhone()))
                .designation(request.getDesignation().trim())
                .joiningDate(request.getJoiningDate())
                .salary(request.getSalary())
                .employmentStatus(request.getEmploymentStatus() != null
                        ? request.getEmploymentStatus() : EmploymentStatus.ACTIVE)
                .employmentType(request.getEmploymentType() != null
                        ? request.getEmploymentType() : EmploymentType.FULL_TIME)
                .workLocation(trimOrNull(request.getWorkLocation()))
                .department(department)
                .user(linkedUser)
                .build();

        Employee saved = employeeRepository.save(employee);
        if (saved.getEmployeeCode() == null || saved.getEmployeeCode().isBlank()) {
            saved.setEmployeeCode(String.format("EMP-%04d", saved.getEmployeeId()));
            saved = employeeRepository.save(saved);
        }

        notificationService.notifyHrAndAdmin(
                NotificationType.EMPLOYEE_CREATED,
                "New Employee Onboarded",
                saved.getFirstName() + " " + saved.getLastName()
                        + " joined " + department.getDepartmentName()
                        + " as " + saved.getDesignation() + ".",
                "/employees/" + saved.getEmployeeId()
        );

        return toResponse(saved, true);
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getAllEmployees() {
        return employeeRepository.findAll(Sort.by(Sort.Direction.ASC, "firstName", "lastName"))
                .stream()
                .map(emp -> toResponse(emp, true))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<EmployeeResponse> searchEmployees(
            String query,
            Long departmentId,
            String designation,
            EmploymentStatus status,
            LocalDate joiningDateFrom,
            LocalDate joiningDateTo,
            int page,
            int size,
            String sortBy,
            String sortDir) {

        String safeSort = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy))
                ? sortBy : "employeeId";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir)
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSort));

        Specification<Employee> spec = (root, criteriaQuery, cb) -> {
            List<Predicate> predicates = new java.util.ArrayList<>();

            if (query != null && !query.isBlank()) {
                String escaped = query.trim().toLowerCase()
                        .replace("!", "!!")
                        .replace("%", "!%")
                        .replace("_", "!_");
                String pattern = "%" + escaped + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("firstName")), pattern, '!'),
                        cb.like(cb.lower(root.get("lastName")), pattern, '!'),
                        cb.like(cb.lower(root.get("email")), pattern, '!'),
                        cb.like(cb.lower(root.get("designation")), pattern, '!'),
                        cb.like(cb.lower(root.get("employeeCode")), pattern, '!')
                ));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("departmentId"), departmentId));
            }
            if (designation != null && !designation.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("designation")), designation.trim().toLowerCase()));
            }
            if (status != null) {
                if (status == EmploymentStatus.ACTIVE) {
                    predicates.add(cb.or(
                            cb.equal(root.get("employmentStatus"), EmploymentStatus.ACTIVE),
                            cb.isNull(root.get("employmentStatus"))
                    ));
                } else {
                    predicates.add(cb.equal(root.get("employmentStatus"), status));
                }
            }
            if (joiningDateFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("joiningDate"), joiningDateFrom));
            }
            if (joiningDateTo != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("joiningDate"), joiningDateTo));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<EmployeeResponse> result = employeeRepository.findAll(spec, pageable)
                .map(emp -> toResponse(emp, true));
        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(Long id, UserPrincipal principal) {
        Employee employee = employeeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with ID: " + id));

        if (!principal.isAdminOrHr()) {
            Employee ownEmployee = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            if (!ownEmployee.getEmployeeId().equals(id)) {
                throw new ForbiddenOperationException("You do not have permission to view another employee's record.");
            }
        }
        return toResponse(employee, true);
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getMyProfile(UserPrincipal principal) {
        Employee employee = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
        return toResponse(employee, true);
    }

    @Transactional
    public EmployeeResponse updateEmployee(Long id, EmployeeRequest request) {
        Employee existing = employeeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with ID: " + id));

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot(normalizedEmail, id)) {
            throw new DuplicateResourceException("Another employee already uses email '" + normalizedEmail + "'.");
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + request.getDepartmentId()));

        existing.setFirstName(request.getFirstName().trim());
        existing.setLastName(request.getLastName().trim());
        existing.setEmail(normalizedEmail);
        existing.setPhone(trimOrNull(request.getPhone()));
        existing.setDesignation(request.getDesignation().trim());
        existing.setJoiningDate(request.getJoiningDate());
        existing.setSalary(request.getSalary());
        existing.setDepartment(department);
        if (request.getEmploymentStatus() != null) {
            existing.setEmploymentStatus(request.getEmploymentStatus());
        }
        if (request.getEmploymentType() != null) {
            existing.setEmploymentType(request.getEmploymentType());
        }
        existing.setWorkLocation(trimOrNull(request.getWorkLocation()));
        if (existing.getEmployeeCode() == null || existing.getEmployeeCode().isBlank()) {
            existing.setEmployeeCode(String.format("EMP-%04d", existing.getEmployeeId()));
        }
        if (request.getUserId() != null) {
            existing.setUser(resolveLinkedUser(request.getUserId(), normalizedEmail));
        }

        Employee saved = employeeRepository.save(existing);
        return toResponse(saved, true);
    }

    @Transactional
    public void deleteEmployee(Long id) {
        if (!employeeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Employee not found with ID: " + id);
        }

        // Remove dependent HR records cleanly inside the transaction to preserve referential integrity
        attendanceRepository.deleteAll(
                attendanceRepository.findByEmployeeEmployeeIdOrderByWorkDateDesc(id, Pageable.unpaged()).getContent()
        );
        leaveRequestRepository.deleteAll(
                leaveRequestRepository.findByEmployeeEmployeeIdOrderByCreatedAtDesc(id, Pageable.unpaged()).getContent()
        );
        payrollRecordRepository.deleteAll(
                payrollRecordRepository.findByEmployeeEmployeeIdOrderByPayYearDescPayMonthDesc(id, Pageable.unpaged()).getContent()
        );

        employeeRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctDesignations() {
        return employeeRepository.findDistinctDesignations();
    }

    @Transactional(readOnly = true)
    public String exportEmployeesCsv() {
        List<Employee> employees = employeeRepository.findAll(Sort.by(Sort.Direction.ASC, "employeeId"));
        StringBuilder sb = new StringBuilder();
        sb.append("Employee Code,First Name,Last Name,Email,Phone,Designation,Department,Joining Date,Status,Type,Work Location,Salary\n");
        for (Employee e : employees) {
            String code = e.getEmployeeCode() != null ? e.getEmployeeCode() : "EMP-" + String.format("%04d", e.getEmployeeId());
            String deptName = e.getDepartment() != null ? e.getDepartment().getDepartmentName() : "";
            EmploymentStatus status = e.getEmploymentStatus() != null ? e.getEmploymentStatus() : EmploymentStatus.ACTIVE;
            EmploymentType type = e.getEmploymentType() != null ? e.getEmploymentType() : EmploymentType.FULL_TIME;
            sb.append(csvCell(code)).append(',')
              .append(csvCell(e.getFirstName())).append(',')
              .append(csvCell(e.getLastName())).append(',')
              .append(csvCell(e.getEmail())).append(',')
              .append(csvCell(e.getPhone())).append(',')
              .append(csvCell(e.getDesignation())).append(',')
              .append(csvCell(deptName)).append(',')
              .append(csvCell(e.getJoiningDate() != null ? e.getJoiningDate().toString() : "")).append(',')
              .append(csvCell(status.name())).append(',')
              .append(csvCell(type.name())).append(',')
              .append(csvCell(e.getWorkLocation())).append(',')
              .append(csvCell(e.getSalary() != null ? e.getSalary().toPlainString() : ""))
              .append('\n');
        }
        return sb.toString();
    }

    public static EmployeeResponse toResponse(Employee emp, boolean includeSalary) {
        String code = emp.getEmployeeCode() != null
                ? emp.getEmployeeCode()
                : (emp.getEmployeeId() != null ? String.format("EMP-%04d", emp.getEmployeeId()) : null);
        return EmployeeResponse.builder()
                .employeeId(emp.getEmployeeId())
                .employeeCode(code)
                .firstName(emp.getFirstName())
                .lastName(emp.getLastName())
                .fullName(emp.getFirstName() + " " + emp.getLastName())
                .email(emp.getEmail())
                .phone(emp.getPhone())
                .designation(emp.getDesignation())
                .joiningDate(emp.getJoiningDate())
                .salary(includeSalary ? emp.getSalary() : null)
                .employmentStatus(emp.getEmploymentStatus() != null ? emp.getEmploymentStatus() : EmploymentStatus.ACTIVE)
                .employmentType(emp.getEmploymentType() != null ? emp.getEmploymentType() : EmploymentType.FULL_TIME)
                .workLocation(emp.getWorkLocation())
                .departmentId(emp.getDepartment() != null ? emp.getDepartment().getDepartmentId() : null)
                .departmentName(emp.getDepartment() != null ? emp.getDepartment().getDepartmentName() : null)
                .departmentCode(emp.getDepartment() != null ? emp.getDepartment().getDepartmentCode() : null)
                .userId(emp.getUser() != null ? emp.getUser().getUserId() : null)
                .createdAt(emp.getCreatedAt())
                .updatedAt(emp.getUpdatedAt())
                .build();
    }

    private User resolveLinkedUser(Long explicitUserId, String email) {
        if (explicitUserId != null) {
            User user = userRepository.findById(explicitUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + explicitUserId));
            employeeRepository.findByUserUserId(explicitUserId).ifPresent(other -> {
                throw new DuplicateResourceException("Selected user account is already linked to another employee.");
            });
            return user;
        }
        return userRepository.findByEmailIgnoreCase(email)
                .filter(u -> employeeRepository.findByUserUserId(u.getUserId()).isEmpty())
                .orElse(null);
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private String csvCell(String raw) {
        if (raw == null) {
            return "";
        }
        String safe = raw;
        if (!safe.isEmpty() && "=+-@".indexOf(safe.charAt(0)) >= 0) {
            safe = "'" + safe;
        }
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }
}
