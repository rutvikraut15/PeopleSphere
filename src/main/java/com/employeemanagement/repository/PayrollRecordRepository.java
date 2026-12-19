package com.employeemanagement.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.employeemanagement.entity.PayrollRecord;

public interface PayrollRecordRepository extends JpaRepository<PayrollRecord, Long> {

    boolean existsByEmployeeEmployeeIdAndPayYearAndPayMonth(Long employeeId, Integer payYear, Integer payMonth);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Optional<PayrollRecord> findByPayrollId(Long payrollId);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<PayrollRecord> findByEmployeeEmployeeIdOrderByPayYearDescPayMonthDesc(Long employeeId, Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<PayrollRecord> findByPayYearAndPayMonthOrderByEmployeeFirstNameAsc(
            Integer payYear,
            Integer payMonth,
            Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<PayrollRecord> findAllByOrderByPayYearDescPayMonthDesc(Pageable pageable);
}
