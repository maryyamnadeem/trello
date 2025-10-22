import { useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

/**
 * Reusable WYSIWYG editor wrapper for react-quill.
 *
 * - value: HTML string
 * - onChange: receives HTML string
 * - placeholder: optional placeholder
 * - readOnly: if true the editor is read-only (useful when showing saved content)
 * - className: wrapper extra classes
 * - autoFocus: when true, focus the editor after mount
 */
interface Props {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    readOnly?: boolean;
    className?: string;
    autoFocus?: boolean;
}

export default function WysiwygEditor({
    value,
    onChange,
    placeholder,
    readOnly = false,
    className = "",
    autoFocus = false,
}: Props) {
    // Disable ESLint warning safely for this one line
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const quillRef = useRef<any>(null);

    useEffect(() => {
        if (!autoFocus) return;

        // Small timeout to ensure editor has fully mounted
        const t = setTimeout(() => {
            try {
                // Get quill instance and focus
                const editor = quillRef.current?.getEditor?.() ?? quillRef.current;
                editor?.focus?.();
            } catch (err) {
                // Ignore if focus fails
                // console.warn("Focus failed", err);
            }
        }, 50);

        return () => clearTimeout(t);
    }, [autoFocus]);

    return (
        <div className={`w-full ${className}`}>
            <ReactQuill
                ref={quillRef}
                theme="snow"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                readOnly={readOnly}
                modules={{
                    toolbar: readOnly
                        ? false
                        : [
                            [{ header: [1, 2, false] }, { font: [] }],
                            ["bold", "italic", "underline", "strike"],
                            [{ list: "ordered" }, { list: "bullet" }],
                            ["link", "image", "code-block"],
                            ["clean"],
                        ],
                }}
            />
        </div>
    );
}
