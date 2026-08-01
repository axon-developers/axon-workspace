package com.axon.controller;

import com.axon.model.Note;
import com.axon.model.StickyNote;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/notes")
@CrossOrigin(origins = "*")
public class NotesController {

    private static final String MODULE_NAME = "notes";
    private static final String FILE_NOTES = "notes.json";
    private static final String FILE_STICKIES = "stickies.json";
    private final StorageService storageService;

    public NotesController(StorageService storageService) {
        this.storageService = storageService;
    }

    // --- Notebook Notes ---

    @GetMapping
    public List<Note> getNotes() {
        return storageService.readList(MODULE_NAME, FILE_NOTES, Note.class);
    }

    @PostMapping
    public Note saveNote(@RequestBody Note note) {
        List<Note> notes = getNotes();
        if (note.getId() == null || note.getId().isEmpty()) {
            note.setId(UUID.randomUUID().toString());
            note.setCreatedAt(java.time.LocalDateTime.now().toString());
            note.setUpdatedAt(java.time.LocalDateTime.now().toString());
            notes.add(note);
        } else {
            note.setUpdatedAt(java.time.LocalDateTime.now().toString());
            notes = notes.stream()
                    .map(n -> n.getId().equals(note.getId()) ? note : n)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, FILE_NOTES, notes);
        return note;
    }

    @DeleteMapping("/{id}")
    public void deleteNote(@PathVariable String id) {
        List<Note> notes = getNotes();
        notes = notes.stream()
                .filter(n -> !n.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, FILE_NOTES, notes);
    }

    // --- Sticky Notes ---

    @GetMapping("/stickies")
    public List<StickyNote> getStickies() {
        return storageService.readList(MODULE_NAME, FILE_STICKIES, StickyNote.class);
    }

    @PostMapping("/stickies")
    public StickyNote saveSticky(@RequestBody StickyNote sticky) {
        List<StickyNote> stickies = getStickies();
        if (sticky.getId() == null || sticky.getId().isEmpty()) {
            sticky.setId(UUID.randomUUID().toString());
            stickies.add(sticky);
        } else {
            stickies = stickies.stream()
                    .map(s -> s.getId().equals(sticky.getId()) ? sticky : s)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, FILE_STICKIES, stickies);
        return sticky;
    }

    @PutMapping("/stickies/bulk")
    public List<StickyNote> saveStickiesBulk(@RequestBody List<StickyNote> stickies) {
        storageService.writeList(MODULE_NAME, FILE_STICKIES, stickies);
        return stickies;
    }

    @DeleteMapping("/stickies/{id}")
    public void deleteSticky(@PathVariable String id) {
        List<StickyNote> stickies = getStickies();
        stickies = stickies.stream()
                .filter(s -> !s.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, FILE_STICKIES, stickies);
    }
}
