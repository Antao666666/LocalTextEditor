window.localTextEditor = (() => {
    let fileHandle = null;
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

        openFile: async () => {
            if (typeof window.showOpenFilePicker !== "function") {
                throw new Error("Браузер не поддерживает прямую работу с локальными файлами.");
            }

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
            const file = await fileHandle.getFile();

            return {
                name: file.name,
                text: await file.text()
            };
        },

        readCurrentFile: async () => {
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
            return { name: fileHandle.name };
        },

        downloadFile: (name, text) => {
            const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = name || "document.txt";
            link.click();
            URL.revokeObjectURL(url);
        },

        saveCache: (cache) => {
            window.localStorage.setItem(
                "local-text-editor-cache",
                JSON.stringify(cache));
        },

        loadCache: () => {
            const value = window.localStorage.getItem("local-text-editor-cache");
            return value ? JSON.parse(value) : null;
        },

        clearCache: () => {
            window.localStorage.removeItem("local-text-editor-cache");
        }
    };
})();
