console.log("test")

self_host = window.location.protocol + "//" + window.location.host;

const dowIntToStr = {
    0: "Monday",
    1: "Tuesday",
    2: "Wednesday",
    3: "Thursday",
    4: "Friday",
    5: "Saturday",
    6: "Sunday"
}
const commands = {
    get_next_lesson,
    open_current_lesson,
    get_day_schedule,
    get_full_schedule
};

function getDow(day) {
    let dow = (new Date().getDay() + 6) % 7;
    const dayParam = day;
    if (dayParam === "yesterday") {
        dow--
    } else if (dayParam === "tomorrow") {
        dow++
    } else if (dayParam) {
        for (const [key, value] of Object.entries(dowIntToStr)) {
            if (value.toLowerCase() === dayParam.toLowerCase()) {
                dow = Number(key)
                break
            }
        }
    }
    return dow
}

const textarea = document.getElementById("prompt_text");

textarea.addEventListener("input", () => {
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
});

textarea.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault()
        submit_prompt(textarea.value)
    }
})

let mediaRecorder;
let audio_segments = []

document.getElementById("record_audio").onclick = async () => {
    const record_audio = document.getElementById("record_audio")

    const fail_process = document.getElementById("fail_process")
    if (fail_process) {
        fail_process.remove()
    }

    if (record_audio.className === "inactive_audio") {
        let stream = null
        while (stream == null) {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }

        mediaRecorder = new MediaRecorder(stream)

        mediaRecorder.ondataavailable = (event) => {
            audio_segments.push(event.data)
        }

        mediaRecorder.onstop = sendAudio;

        const recording = document.createElement("p")
        recording.textContent = "Started recording the audio..."
        recording.id = "recording"
        document.getElementById("prompt_div").append(recording)
        record_audio.className = "active_audio"

        mediaRecorder.start()
    } else {
        mediaRecorder.stop()
        document.getElementById("recording").remove()
        record_audio.className = "inactive_audio"
    }
}

async function sendAudio() {
    const blob = new Blob(audio_segments, { type: "audio/webm" })

    const formData = new FormData();
    formData.append("recording", blob, "temp_recording.webm");

    try {
        const audio_processing = document.createElement("p")
        audio_processing.textContent = "Started transcribing the audio..."
        audio_processing.id = "audio_processing"
        document.getElementById("prompt_div").append(audio_processing)

        const response = await fetch(self_host + `/transcribe`, {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
        const msg = await response.json()
        console.log("transcribed text: " + msg["message"])

        document.getElementById("audio_processing").remove()

        await submit_prompt(msg["message"])

    } catch (error) {
        console.error(error.message)

        const audio_process_msg = document.createElement("p")
        audio_process_msg.textContent = `An error occurred while processing audio message: ${error.message}`
        audio_process_msg.id = "fail_process"
        document.getElementById("prompt_div").append(audio_process_msg)
    }
}

async function submit_prompt(msg) {
    const fail = document.getElementById("unknown_method")
    if (fail) {
        fail.remove()
    }

    try {
        const intent_process_msg = document.createElement("p")
        intent_process_msg.textContent = "Started processing the message..."
        intent_process_msg.id = "start_intent_process"
        document.getElementById("prompt_div").append(intent_process_msg)

        const response = await fetch(self_host + `/fetch-method/?msg=${encodeURIComponent(msg)}`);
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }

        intent_process_msg.remove()
        print_methods((await response.json()))
    } catch (error) {
        console.error(error.message)

        const fail_process = document.createElement("p")
        fail_process.textContent = `An error occurred while classifying the message: ${error.message}`
        fail_process.id = "fail_process"
        document.getElementById("prompt_div").append(fail_process)
    }
}

function print_methods(response) {
    let methods = response["methods"]
    let methods_div = document.getElementById("methods_div")
    while (methods_div.firstChild) {
        methods_div.removeChild(methods_div.firstChild);
    }

    console.log(methods)
    for (const method of methods) {
       console.log(method)
       const fn = commands[method["command"]]
       if (fn) {
            fn(method["parameters"]);
       } else {
           const fail = document.createElement("p")
           fail.textContent = "Failed to classify what information you want to retrieve. Please, clarify or change your request."
           fail.id = "unknown_method"
           document.getElementById("methods_div").append(fail)
       }
    }
}
async function open_current_lesson(params) {
    let lesson = await (await fetch(api_host + `/current-lesson?group_id=${group_id}&json=true`)).json()
    print_lesson(lesson)
}

async function get_next_lesson(params) {
    let lesson_on = params["lesson_on"]
    if (lesson_on == null) {
        lesson_on = ""
    }
    let dow = getDow(params["day"])
    console.log(lesson_on, dow)
    let lesson = await (await fetch(api_host + `/next-lesson?group_id=${group_id}&json=true&lesson_on=${lesson_on}&dow=${dow}`)).json()
    print_lesson(lesson)
}

async function get_day_schedule(params) {
    let dow = getDow(params["day"])

    let schedule = await (await fetch(api_host + `/schedule?dow=${dow}`)).json()
    print_schedule(schedule)
}

async function get_full_schedule(params) {
    let full_schedule = await (await fetch(api_host + `/schedule?full=true`)).json()
    print_full_schedule(full_schedule)
}

function print_lesson(lesson) {
    console.log(lesson)
    let methods_div = document.getElementById("methods_div")
    if (lesson["present"] === true) {
        lesson = lesson["lesson"]
        const lessonDiv = document.createElement("div");

        lessonDiv.className = "lesson_div"

        const subject = document.createElement("h2");
        subject.textContent = lesson["subject"];

        const dow = document.createElement("p")
        dow.textContent = dowIntToStr[lesson["dow"]]

        const time = document.createElement("p");
        time.textContent = `${lesson["time_start"].slice(11, 16)}—${lesson["time_end"].slice(11, 16)}`;

        const meeting = document.createElement("p");
        meeting.textContent = `Meeting ID: ${lesson["meeting_id"]}`;

        const password = document.createElement("p");
        password.textContent = `Password: ${lesson["password"]}`;

        const linkAncText = document.createElement("a")
        linkAncText.textContent = lesson["link"]
        linkAncText.href = lesson["link"]
        linkAncText.target = "_blank"


        const linkButton = document.createElement("button");
        linkButton.className = "linkButton"
        linkButton.href = lesson["link"];
        linkButton.textContent = "Join lesson"
        linkButton.onclick = () => window.open(lesson['link'], '_blank')

        lessonDiv.append(
            subject,
            dow,
            time,
            meeting,
            password,
            linkAncText,
            document.createElement("br"),
            linkButton
        );

        methods_div.appendChild(lessonDiv);
    } else {
        const lessonDiv = document.createElement("div");

        lessonDiv.style.border = "1px solid black";
        lessonDiv.style.padding = "10px";
        lessonDiv.style.margin = "10px 0";

        const noLessons = document.createElement("p")
        noLessons.textContent = "No lesson that satisfies your request was found"

        lessonDiv.append(
            noLessons
        )

        methods_div.append(lessonDiv)
    }
}

function print_schedule(schedule) {
    console.log(schedule)
    let methods_div = document.getElementById("methods_div")
    if (schedule["present"] === true) {
        schedule = schedule["schedule"]
        const table = document.createElement("table");
        table.style.width = "95%"
        table.classList.add("table_wrapper", "schedule_table")

        const headers = ["subject", "time_start"];
        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");

        headers.forEach(key => {
            const th = document.createElement("th");
            th.textContent = key === "time_start" ? "Time" : "Subject";
            th.style.padding = "8px";
            headRow.appendChild(th);
        });

        thead.appendChild(headRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");

        let n = 1
        schedule.forEach(item => {
            const row = document.createElement("tr");

            headers.forEach(key => {
                const td = document.createElement("td");

                if (key === "time_start") {
                    td.textContent = `${item["time_start"].slice(11, 16)} — ${item["time_end"].slice(11, 16)}`;
                } else {
                    td.textContent = `${n}. ${item[key]}`;
                }
                td.style.padding = "8px";
                row.appendChild(td);
            });

            tbody.appendChild(row);
            n++
        });

        table.appendChild(tbody);
        methods_div.appendChild(table);
    } else {
        const p = document.createElement("p")
        p.textContent = "There are no lessons for that day"
        methods_div.append(p)
    }
}

function print_full_schedule(full_schedule) {
    const days = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
    ];

    const table_wrapper = document.createElement("div")
    table_wrapper.className = "table_wrapper"

    const table = document.createElement("table");
    table.className = "schedule_table"
    table.style.borderCollapse = "collapse";
    table.style.width = "100%";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");

    days.forEach(day => {
        const th = document.createElement("th");

        th.textContent = day;
        th.style.padding = "10px";

        headRow.appendChild(th);
    });

    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    const row = document.createElement("tr");

    full_schedule.forEach(dayLessons => {
        const td = document.createElement("td");

        td.style.verticalAlign = "top";
        td.style.padding = "10px";
        td.style.minWidth = "100px";
        td.style.maxWidth = "180px";

        let n = 1
        if (dayLessons && dayLessons.length > 0) {
            dayLessons.forEach(lesson => {
                const lessonDiv = document.createElement("div");
                lessonDiv.style.marginBottom = "15px";

                const subject = document.createElement("div");
                subject.textContent = `${n}. ${lesson["subject"]}`
                subject.style.fontWeight = "bold";

                const time = document.createElement("div");

                const start = lesson["time_start"].substring(11, 16);
                const end = lesson["time_end"].substring(11, 16);

                time.textContent = `${start} - ${end}`;
                lessonDiv.append(subject, time);
                td.appendChild(lessonDiv);
                n++
            });
        }

        row.appendChild(td);
    });

    tbody.appendChild(row);
    table.appendChild(tbody);
    table_wrapper.appendChild(table)

    document.getElementById("methods_div").append(table_wrapper)
}
