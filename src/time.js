export function convert_time(time) {
    const date = new Date(time.replace(" ", "T") + "Z");
    return date.toLocaleString();
}