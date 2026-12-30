import { InputHTMLAttributes } from 'react';
import { Checkbox as BoardCheckbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import { cx } from '@/Components/boardui/utils/cx';

/**
 * Compatibility wrapper around Board UI `Checkbox` that keeps the DOM-style
 * change event contract expected by legacy form components.
 */
export default function Checkbox({
    className = '',
    checked,
    onChange,
    name,
    disabled,
    id,
}: InputHTMLAttributes<HTMLInputElement>) {
    return (
        <BoardCheckbox
            id={id}
            name={name}
            isDisabled={disabled}
            isSelected={Boolean(checked)}
            className={cx(className)}
            onChange={(next) => {
                if (!onChange) {
                    return;
                }
                const synthetic = {
                    target: { checked: next, name, type: 'checkbox', id },
                } as unknown as React.ChangeEvent<HTMLInputElement>;
                onChange(synthetic);
            }}
        />
    );
}
