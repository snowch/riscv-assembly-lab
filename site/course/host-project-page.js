// Copyright © 2026 Christopher Snow. Page adapter uses the common workbench.
import {createWorkbench} from "./workbench-controller.js";
import {setupTheme,renderCompletion} from "./home.js";
import {setupCourseNavigation} from "./navigation.js";
setupTheme();setupCourseNavigation();renderCompletion();
createWorkbench(JSON.parse(document.getElementById("lesson-data").textContent));
