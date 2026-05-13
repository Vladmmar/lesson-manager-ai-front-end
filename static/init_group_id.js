group_id = localStorage.getItem("group_id")
console.log(group_id)
if (group_id == null) {
    const group_div = document.createElement("div");
    group_div.style.position = "fixed";
    group_div.style.top = "0";
    group_div.style.left = "0";
    group_div.style.width = "100%";
    group_div.style.height = "100%";
    group_div.style.background = "white";
    group_div.style.display = "flex";
    group_div.style.flexDirection = "column";
    group_div.style.justifyContent = "center";
    group_div.style.alignItems = "center";
    group_div.style.zIndex = "9999";

    h2 = document.createElement("h2")
    h2.textContent = "Please enter your group id"
    inp_div = document.createElement("div")
    inp_div.style.display = "flex"
    group_button = document.createElement("button")
    group_button.textContent = "Enter"
    group_button.onclick = () => {
        const group_id_input = group_input.value
        if (group_id_input === "" || !Number.isInteger(Number(group_id_input))) {
            location.reload()
        } else {
            localStorage.setItem("group_id", group_id_input)
            group_div.remove()
        }
    }
    group_input = document.createElement("input")
    group_input.type = "text"
    group_input.id = "group_input"
    group_input.focus()
    group_input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            group_button.click()
        }
    })
    inp_div.append(group_input, group_button)
    label = document.createElement("label")
    label.appendChild(h2)
    label.htmlFor = "group_input"

    group_div.append(label, inp_div)
    document.body.append(group_div)
}