package com.employeemanagement.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LeaveReviewRequest {

    @Size(max = 300, message = "Review comment must not exceed 300 characters")
    private String reviewComment;
}
