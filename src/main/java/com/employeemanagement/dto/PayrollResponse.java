package com.employeemanagement.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.employeemanagement.entity.enums.PayrollStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayrollResponse {
    private Long payrollId;
    private Long employeeId;
    private String employeeCode;
    private String employeeName;
    private String designation;
    private String departmentName;
    private Integer payYear;
    private Integer payMonth;
    private BigDecimal basicSalary;
    private BigDecimal allowances;
    private BigDecimal bonus;
    private BigDecimal deductions;
    private BigDecimal grossSalary;
    private BigDecimal netSalary;
    private PayrollStatus status;
    private LocalDate paidDate;
    private String notes;
    private Instant createdAt;
}
