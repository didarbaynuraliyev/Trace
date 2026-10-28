package dev.trace.judge;

import dev.trace.judge.dto.JudgeResult;
import dev.trace.judge.dto.RunRequest;
import dev.trace.judge.dto.SubmitRequest;
import dev.trace.judge.dto.SystemInfoResponse;
import dev.trace.judge.dto.TraceRequest;
import dev.trace.judge.dto.TraceResult;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class JudgeController {
    private final JudgeService judgeService;

    @PostMapping("/problems/{slug}/run")
    public JudgeResult run(@PathVariable String slug, @RequestBody RunRequest request) {
        return judgeService.run(slug, request);
    }

    @PostMapping("/problems/{slug}/submit")
    public JudgeResult submit(@PathVariable String slug, @RequestBody SubmitRequest request) {
        return judgeService.submit(slug, request);
    }

    @PostMapping("/problems/{slug}/trace")
    public TraceResult trace(@PathVariable String slug, @RequestBody TraceRequest request) {
        return judgeService.trace(slug, request);
    }

    @GetMapping("/system")
    public SystemInfoResponse system() {
        return judgeService.systemInfo();
    }
}
