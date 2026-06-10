package org.example.to_do_list_app.service;

import org.example.to_do_list_app.model.Task;
import org.example.to_do_list_app.repository.TaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TaskService {

    @Autowired
    private TaskRepository taskRepository;

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public Task createTask(Task task) {
        return taskRepository.save(task);
    }

    public Optional<Task> updateTask(Long id, Task taskDetails) {
        return taskRepository.findById(id).map(task -> {
            task.setTitle(taskDetails.getTitle());
            task.setDueDate(taskDetails.getDueDate());
            task.setCompleted(taskDetails.isCompleted());
            return taskRepository.save(task);
        });
    }

    public Optional<Task> toggleTaskCompletion(Long id) {
        return taskRepository.findById(id).map(task -> {
            task.setCompleted(!task.isCompleted());
            return taskRepository.save(task);
        });
    }

    public boolean smartDeleteTask(Long id) {
        return taskRepository.findById(id).map(task -> {
            if (task.isCompleted()) {
                // If task is completed, delete permanently
                taskRepository.delete(task);
            } else {
                // If task is pending, move to trash (soft delete)
                task.setDeleted(true);
                taskRepository.save(task);
            }
            return true;
        }).orElse(false);
    }

    public boolean restoreTask(Long id) {
        return taskRepository.findById(id).map(task -> {
            task.setDeleted(false);
            task.setCompleted(false);
            taskRepository.save(task);
            return true;
        }).orElse(false);
    }
    
    public boolean hardDeleteTask(Long id) {
        if (taskRepository.existsById(id)) {
            taskRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
