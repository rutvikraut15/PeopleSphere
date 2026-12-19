package com.employeemanagement.service;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.NotificationResponse;
import com.employeemanagement.entity.Notification;
import com.employeemanagement.entity.User;
import com.employeemanagement.entity.enums.NotificationType;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.NotificationRepository;
import com.employeemanagement.security.UserPrincipal;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void notifyRole(
            String role,
            NotificationType type,
            String title,
            String message,
            String link) {
        Notification notification = Notification.builder()
                .targetRole(role)
                .type(type)
                .title(title)
                .message(message)
                .link(link)
                .read(Boolean.FALSE)
                .build();
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyHrAndAdmin(
            NotificationType type,
            String title,
            String message,
            String link) {
        notifyRole("ADMIN", type, title, message, link);
        notifyRole("HR", type, title, message, link);
    }

    @Transactional
    public void notifyUser(
            User user,
            NotificationType type,
            String title,
            String message,
            String link) {
        if (user == null) {
            return;
        }
        Notification notification = Notification.builder()
                .targetUser(user)
                .type(type)
                .title(title)
                .message(message)
                .link(link)
                .read(Boolean.FALSE)
                .build();
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotifications(UserPrincipal principal, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        return notificationRepository
                .findRelevantNotifications(
                        principal.getUserId(),
                        principal.getRole(),
                        PageRequest.of(0, safeLimit))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UserPrincipal principal) {
        return notificationRepository.countUnreadForUser(
                principal.getUserId(),
                principal.getRole());
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, UserPrincipal principal) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with ID: " + notificationId));

        boolean belongsToUser = notification.getTargetUser() != null
                && notification.getTargetUser().getUserId().equals(principal.getUserId());
        boolean belongsToRole = notification.getTargetUser() == null
                && (notification.getTargetRole() == null
                        || notification.getTargetRole().equals(principal.getRole()));

        if (!belongsToUser && !belongsToRole) {
            throw new ForbiddenOperationException("You cannot modify another user's notification.");
        }

        notification.setRead(Boolean.TRUE);
        return toResponse(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllAsRead(UserPrincipal principal) {
        return notificationRepository.markAllAsReadForUser(
                principal.getUserId(),
                principal.getRole());
    }

    private NotificationResponse toResponse(Notification notification) {
        return NotificationResponse.builder()
                .notificationId(notification.getNotificationId())
                .type(notification.getType())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .link(notification.getLink())
                .read(Boolean.TRUE.equals(notification.getRead()))
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
