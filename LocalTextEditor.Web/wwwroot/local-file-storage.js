window.localTextEditor = (() => {
    let fileHandle = null;
    let fallbackFile = null;
    let beforeUnloadHandler = null;

    async function requestWritePermission() {
        if (!fileHandle) {
            return false;
        }

        if (!fileHandle.queryPermission || !fileHandle.requestPermission) {
            return false;
        }

        const options = { mode: "readwrite" };
        const currentPermission = await fileHandle.queryPermission(options);

        if (currentPermission === "granted") {
            return true;
        }

        return await fileHandle.requestPermission(options) === "granted";
    }

    return {
        setBeforeUnloadWarning: (enabled) => {
            if (enabled && !beforeUnloadHandler) {
                beforeUnloadHandler = (event) => {
                    event.preventDefault();
                    event.returnValue = "";
                };

                window.addEventListener("beforeunload", beforeUnloadHandler);
            }
            else if (!enabled && beforeUnloadHandler) {
                window.removeEventListener("beforeunload", beforeUnloadHandler);
                beforeUnloadHandler = null;
            }
        },

        isFileSystemAccessSupported: () =>
            typeof window.showOpenFilePicker === "function",

        hasCurrentFileHandle: () => fileHandle !== null,

        openFile: async () => {
            if (typeof window.showOpenFilePicker === "function") {
                const handles = await window.showOpenFilePicker({
                    multiple: false,
                    types: [
                        {
                            description: "Текстовые файлы",
                            accept: { "text/plain": [".txt", ".log", ".md", ".csv"] }
                        }
                    ]
                });

                fileHandle = handles[0];
                fallbackFile = null;
                const file = await fileHandle.getFile();

                return {
                    name: file.name,
                    text: await file.text()
                };
            }

            return await new Promise((resolve, reject) => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".txt,.log,.md,.csv,text/plain";

                input.addEventListener("change", async () => {
                    const file = input.files?.[0];
                    input.remove();

                    if (!file) {
                        reject(new DOMException("Открытие отменено.", "AbortError"));
                        return;
                    }

                    try {
                        fallbackFile = file;
                        fileHandle = null;
                        resolve({ name: file.name, text: await file.text() });
                    }
                    catch (error) {
                        reject(error);
                    }
                });

                document.body.appendChild(input);
                input.click();
            });
        },

        readCurrentFile: async () => {
            if (fallbackFile) {
                return {
                    name: fallbackFile.name,
                    text: await fallbackFile.text()
                };
            }

            if (!fileHandle) {
                throw new Error("Локальный файл ещё не выбран.");
            }

            const file = await fileHandle.getFile();
            return {
                name: file.name,
                text: await file.text()
            };
        },

        saveCurrentFile: async (text) => {
            if (!fileHandle) {
                return false;
            }

            if (!await requestWritePermission()) {
                return false;
            }

            const writable = await fileHandle.createWritable();
            await writable.write(text);
            await writable.close();
            return true;
        },

        saveNewFile: async (suggestedName, text) => {
            if (typeof window.showSaveFilePicker !== "function") {
                return { name: "" };
            }

            fileHandle = await window.showSaveFilePicker({
                suggestedName: suggestedName || "document.txt",
                types: [
                    {
                        description: "Текстовые файлы",
                        accept: { "text/plain": [".txt"] }
                    }
                ]
            });

            const writable = await fileHandle.createWritable();
            await writable.write(text);
            await writable.close();
            fallbackFile = null;
            return { name: fileHandle.name };
        },

        downloadFile: (name, text) => {
            const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = name || "document.txt";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 0);
        },

        saveCache: (cache) => {
            window.localStorage.setItem(
                "local-text-editor-cache",
                JSON.stringify(cache));
        },

        loadCache: () => {
            const value = window.localStorage.getItem("local-text-editor-cache");
            if (!value) {
                return null;
            }

            try {
                return JSON.parse(value);
            }
            catch {
                throw new Error("Локальный кэш повреждён.");
            }
        },

        clearCache: () => {
            window.localStorage.removeItem("local-text-editor-cache");
        }
    };
})();
