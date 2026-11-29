namespace LocalTextEditor.Services;

public class DiffService
{
    public string Compare(string oldText, string newText)
    {
        string[] oldLines = oldText
            .Replace("\r\n", "\n")
            .Split('\n');

        string[] newLines = newText
            .Replace("\r\n", "\n")
            .Split('\n');

        int maxLines = Math.Max(oldLines.Length, newLines.Length);

        List<string> differences = new();

        for (int i = 0; i < maxLines; i++)
        {
            string oldLine = i < oldLines.Length
                ? oldLines[i]
                : string.Empty;

            string newLine = i < newLines.Length
                ? newLines[i]
                : string.Empty;

            if (oldLine != newLine)
            {
                differences.Add($"Строка {i + 1}:");
                differences.Add($"Было: {oldLine}");
                differences.Add($"Стало: {newLine}");
                differences.Add(string.Empty);
            }
        }

        if (differences.Count == 0)
            return "Различий не обнаружено.";

        return string.Join(Environment.NewLine, differences);
    }
}