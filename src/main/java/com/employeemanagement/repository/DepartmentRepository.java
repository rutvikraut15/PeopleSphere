package com.employeemanagement.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.employeemanagement.entity.Department;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    boolean existsByDepartmentName(String departmentName);

    boolean existsByDepartmentNameIgnoreCase(String departmentName);

    boolean existsByDepartmentNameIgnoreCaseAndDepartmentIdNot(String departmentName, Long departmentId);

    Optional<Department> findByDepartmentNameIgnoreCase(String departmentName);

    interface DepartmentSummaryProjection {
        Long getDepartmentId();
        String getDepartmentName();
        String getDepartmentCode();
        String getLocation();
        String getDescription();
        Long getEmployeeCount();
        BigDecimal getAverageSalary();
        Instant getCreatedAt();
    }

    @Query("""
            SELECT d.departmentId AS departmentId,
                   d.departmentName AS departmentName,
                   d.departmentCode AS departmentCode,
                   d.location AS location,
                   d.description AS description,
                   COUNT(e.employeeId) AS employeeCount,
                   AVG(e.salary) AS averageSalary,
                   d.createdAt AS createdAt
            FROM Department d
            LEFT JOIN d.employees e
            GROUP BY d.departmentId, d.departmentName, d.departmentCode, d.location, d.description, d.createdAt
            ORDER BY d.departmentName ASC
            """)
    List<DepartmentSummaryProjection> findAllSummaries();
}
