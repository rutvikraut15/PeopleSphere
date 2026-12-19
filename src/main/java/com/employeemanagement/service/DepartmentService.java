package com.employeemanagement.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.DepartmentRequest;
import com.employeemanagement.dto.DepartmentResponse;
import com.employeemanagement.dto.EmployeeResponse;
import com.employeemanagement.entity.Department;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.exception.BusinessRuleException;
import com.employeemanagement.exception.DuplicateResourceException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;

    public DepartmentService(
            DepartmentRepository departmentRepository,
            EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional
    public DepartmentResponse addDepartment(DepartmentRequest request) {
        String name = request.getDepartmentName().trim();
        if (departmentRepository.existsByDepartmentNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department '" + name + "' already exists.");
        }

        String code = (request.getDepartmentCode() != null && !request.getDepartmentCode().isBlank())
                ? request.getDepartmentCode().trim().toUpperCase(Locale.ROOT)
                : generateCode(name);

        Department department = Department.builder()
                .departmentName(name)
                .departmentCode(code)
                .location(trimOrNull(request.getLocation()))
                .description(trimOrNull(request.getDescription()))
                .build();

        Department saved = departmentRepository.save(department);
        return toSummaryResponse(saved, 0L, null);
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments(boolean includeSalary) {
        return departmentRepository.findAllSummaries().stream()
                .map(proj -> DepartmentResponse.builder()
                        .departmentId(proj.getDepartmentId())
                        .departmentName(proj.getDepartmentName())
                        .departmentCode(proj.getDepartmentCode())
                        .location(proj.getLocation())
                        .description(proj.getDescription())
                        .employeeCount(proj.getEmployeeCount() != null ? proj.getEmployeeCount() : 0L)
                        .averageSalary(includeSalary && proj.getAverageSalary() != null
                                ? proj.getAverageSalary().setScale(2, RoundingMode.HALF_UP)
                                : null)
                        .createdAt(proj.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getDepartmentById(Long id, boolean includeSalary) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with ID: " + id));

        List<Employee> deptEmployees = employeeRepository.findByDepartmentDepartmentIdOrderByFirstNameAsc(id);
        List<EmployeeResponse> employeeResponses = deptEmployees.stream()
                .map(emp -> EmployeeService.toResponse(emp, includeSalary))
                .toList();

        BigDecimal avgSalary = null;
        if (includeSalary && !deptEmployees.isEmpty()) {
            BigDecimal sum = deptEmployees.stream()
                    .map(Employee::getSalary)
                    .filter(s -> s != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            long countWithSalary = deptEmployees.stream().filter(e -> e.getSalary() != null).count();
            if (countWithSalary > 0) {
                avgSalary = sum.divide(BigDecimal.valueOf(countWithSalary), 2, RoundingMode.HALF_UP);
            }
        }

        return DepartmentResponse.builder()
                .departmentId(department.getDepartmentId())
                .departmentName(department.getDepartmentName())
                .departmentCode(department.getDepartmentCode())
                .location(department.getLocation())
                .description(department.getDescription())
                .employeeCount(deptEmployees.size())
                .averageSalary(avgSalary)
                .createdAt(department.getCreatedAt())
                .employees(employeeResponses)
                .build();
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department existing = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with ID: " + id));

        String name = request.getDepartmentName().trim();
        if (departmentRepository.existsByDepartmentNameIgnoreCaseAndDepartmentIdNot(name, id)) {
            throw new DuplicateResourceException("Another department named '" + name + "' already exists.");
        }

        existing.setDepartmentName(name);
        if (request.getDepartmentCode() != null && !request.getDepartmentCode().isBlank()) {
            existing.setDepartmentCode(request.getDepartmentCode().trim().toUpperCase(Locale.ROOT));
        } else if (existing.getDepartmentCode() == null) {
            existing.setDepartmentCode(generateCode(name));
        }
        existing.setLocation(trimOrNull(request.getLocation()));
        existing.setDescription(trimOrNull(request.getDescription()));

        Department saved = departmentRepository.save(existing);
        long count = employeeRepository.countByDepartmentDepartmentId(id);
        return toSummaryResponse(saved, count, null);
    }

    @Transactional
    public void deleteDepartment(Long id) {
        if (!departmentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Department not found with ID: " + id);
        }

        long assignedCount = employeeRepository.countByDepartmentDepartmentId(id);
        if (assignedCount > 0) {
            throw new BusinessRuleException(
                    "Cannot delete department because " + assignedCount
                            + " employee(s) are currently assigned to it. Reassign employees before deleting.");
        }

        departmentRepository.deleteById(id);
    }

    private DepartmentResponse toSummaryResponse(Department dept, long count, BigDecimal avgSalary) {
        return DepartmentResponse.builder()
                .departmentId(dept.getDepartmentId())
                .departmentName(dept.getDepartmentName())
                .departmentCode(dept.getDepartmentCode())
                .location(dept.getLocation())
                .description(dept.getDescription())
                .employeeCount(count)
                .averageSalary(avgSalary)
                .createdAt(dept.getCreatedAt())
                .build();
    }

    private String generateCode(String name) {
        String cleaned = name.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
        return cleaned.length() >= 4 ? cleaned.substring(0, 4) : cleaned;
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
