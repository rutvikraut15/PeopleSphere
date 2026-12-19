package com.employeemanagement.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceSummaryResponse {
    private int year;
    private int month;
    private long totalDays;
    private long presentDays;
    private long lateDays;
    private long halfDays;
    private long absentDays;
    private BigDecimal totalWorkHours;
    private AttendanceResponse todayRecord;
}
