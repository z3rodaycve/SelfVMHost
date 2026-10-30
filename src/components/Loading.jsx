function Loading({ text }) {
    return (
        <>
            <div class="flex modal z-10">
                <div class="w-fit h-fit mx-5 p-5 bg-(--main-bg) border border-(--main-border) rounded-lg">
                    <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                        <div class="loader"></div>
                        <p>{text}</p>
                    </div>
                </div>
            </div>
        </>
    )
}

export default Loading