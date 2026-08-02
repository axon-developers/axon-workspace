package com.axon.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ViewController {
    @GetMapping(value = {
        "/",
        "/todo",
        "/cards",
        "/notes",
        "/worldclock",
        "/mreq",
        "/dashboard"
    })
    public String forward() {
        return "forward:/index.html";
    }
}
