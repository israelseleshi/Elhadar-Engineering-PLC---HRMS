import {
    forwardRef,
    InputHTMLAttributes,
    useEffect,
    useImperativeHandle,
    useRef,
} from 'react';
import { InputBase, TextField } from '@/Components/boardui/components/base/input/input';
import { cx } from '@/Components/boardui/utils/cx';

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
    isFocused?: boolean;
};

/**
 * Compatibility wrapper around Board UI `TextField` + `InputBase`.
 */
export default forwardRef<{ focus: () => void }, TextInputProps>(function TextInput(
    {
        type = 'text',
        className = '',
        isFocused = false,
        onChange,
        value,
        name,
        size: _size,
        ...props
    },
    ref,
) {
    const groupRef = useRef<HTMLDivElement>(null);

    const focusInput = () => {
        groupRef.current?.querySelector('input')?.focus();
    };

    useImperativeHandle(ref, () => ({ focus: focusInput }));

    useEffect(() => {
        if (isFocused) {
            focusInput();
        }
    }, [isFocused]);

    return (
        <TextField
            {...(value !== undefined ? { value: String(value) } : {})}
            onChange={(next) => {
                if (!onChange) {
                    return;
                }
                const synthetic = {
                    target: { value: next, name },
                } as unknown as React.ChangeEvent<HTMLInputElement>;
                onChange(synthetic);
            }}
            className="w-full"
        >
            <InputBase
                {...(props as Record<string, unknown>)}
                type={type}
                name={name}
                groupRef={groupRef}
                fieldClassName={cx('w-full', className)}
            />
        </TextField>
    );
});
