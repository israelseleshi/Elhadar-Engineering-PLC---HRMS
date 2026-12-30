import {
    forwardRef,
    InputHTMLAttributes,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { InputBase, TextField } from '@/Components/boardui/components/base/input/input';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { cx } from '@/Components/boardui/utils/cx';

type PasswordInputProps = InputHTMLAttributes<HTMLInputElement> & {
    isFocused?: boolean;
};

/**
 * Compatibility wrapper around Board UI `TextField` + `InputBase` so auth
 * forms keep their native input event contract while rendering Board UI fields.
 */
export default forwardRef<{ focus: () => void }, PasswordInputProps>(function PasswordInput(
    {
        className = '',
        isFocused = false,
        type: _type,
        onChange,
        value,
        name,
        size: _size,
        ...props
    },
    ref,
) {
    const [visible, setVisible] = useState(false);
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
                type={visible ? 'text' : 'password'}
                name={name}
                groupRef={groupRef}
                fieldClassName={cx('w-full', className)}
                trailingAddon={
                    <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        iconOnly
                        leadingIcon={visible ? EyeOff : Eye}
                        tabIndex={-1}
                        onClick={() => setVisible((v) => !v)}
                        aria-label={visible ? 'Hide password' : 'Show password'}
                        title={visible ? 'Hide password' : 'Show password'}
                        className="rounded-lg"
                    />
                }
            />
        </TextField>
    );
});
