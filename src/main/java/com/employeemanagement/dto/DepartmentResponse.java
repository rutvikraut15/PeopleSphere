package com.employeemanagement.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DepartmentResponse {
    private Long departmentId;
    private String departmentName;
    private String departmentCode;
    private String location;
    private String description;
    private long employeeCount;
    private BigDecimal averageSalary;
    private Instant createdAt;
    private List<EmployeeResponse> employees;
}
