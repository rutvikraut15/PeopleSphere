package com.employeemanagement.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.employeemanagement.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
            SELECT n FROM Notification n
            WHERE (n.targetUser IS NOT NULL AND n.targetUser.userId = :userId)
               OR (n.targetUser IS NULL AND (n.targetRole = :role OR n.targetRole IS NULL))
            ORDER BY n.createdAt DESC
            """)
    List<Notification> findRelevantNotifications(
            @Param("userId") Long userId,
            @Param("role") String role,
            Pageable pageable);

    @Query("""
            SELECT COUNT(n) FROM Notification n
            WHERE n.read = false
              AND ((n.targetUser IS NOT NULL AND n.targetUser.userId = :userId)
               OR (n.targetUser IS NULL AND (n.targetRole = :role OR n.targetRole IS NULL)))
            """)
    long countUnreadForUser(@Param("userId") Long userId, @Param("role") String role);

    @Modifying
    @Query("""
            UPDATE Notification n SET n.read = true
            WHERE n.read = false
              AND ((n.targetUser IS NOT NULL AND n.targetUser.userId = :userId)
               OR (n.targetUser IS NULL AND (n.targetRole = :role OR n.targetRole IS NULL)))
            """)
    int markAllAsReadForUser(@Param("userId") Long userId, @Param("role") String role);
}
