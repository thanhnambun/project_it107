package com.example.project.service;

import com.example.project.model.entity.Notification;
import com.example.project.model.entity.User;

import java.util.List;

public interface NotificationService {
    List<Notification> getNotificationsForUser(int userId);

    Notification createNotification(int userId, int actorId, Notification.NotificationType type, String content,
            Integer referenceId);

    void markAsRead(int notificationId, int userId);

    void markAllAsRead(int userId);
}
