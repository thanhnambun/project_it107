package com.example.project.service.impl;

import com.example.project.model.entity.Notification;
import com.example.project.model.entity.User;
import com.example.project.repository.NotificationRepository;
import com.example.project.repository.UserRepository;
import com.example.project.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Override
    public List<Notification> getNotificationsForUser(int userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Override
    public Notification createNotification(int userId, int actorId, Notification.NotificationType type, String content,
            Integer referenceId) {
        // Không tạo thông báo cho chính mình (trừ khi cần thiết)
        if (userId == actorId) {
            return null;
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new NoSuchElementException("Actor not found"));

        Notification notification = Notification.builder()
                .user(user)
                .actor(actor)
                .type(type)
                .content(content)
                .referenceId(referenceId)
                .isRead(false)
                .build();

        return notificationRepository.save(notification);
    }

    @Override
    public void markAsRead(int notificationId, int userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new NoSuchElementException("Notification not found"));

        if (notification.getUser().getId() != userId) {
            throw new RuntimeException("Unauthorized");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Override
    public void markAllAsRead(int userId) {
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification notification : notifications) {
            if (!notification.getIsRead()) {
                notification.setIsRead(true);
            }
        }
        notificationRepository.saveAll(notifications);
    }
}
