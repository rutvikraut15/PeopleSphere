package com.employeemanagement.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.employeemanagement.entity.enums.LeaveStatus;
import com.employeemanagement.entity.enums.LeaveType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveResponse {
    private Long leaveId;
    private Long employeeId;
    private String employeeCode;
    private String employeeName;
    private String departmentName;
    private LeaveType leaveType;
    private LocalDate startDate;
    private LocalDate endDate;
    private int totalDays;
    private String reason;
    private LeaveStatus status;
    private String reviewComment;
    private String reviewedBy;
    private Instant reviewedAt;
    private Instant createdAt;
}
