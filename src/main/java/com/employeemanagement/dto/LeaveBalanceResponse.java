package com.employeemanagement.dto;

import java.util.List;

import com.employeemanagement.entity.enums.LeaveType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveBalanceResponse {
    private Long employeeId;
    private int year;
    private List<BalanceItem> balances;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BalanceItem {
        private LeaveType leaveType;
        private int annualAllowance;
        private int usedDays;
        private int remainingDays;
    }
}
