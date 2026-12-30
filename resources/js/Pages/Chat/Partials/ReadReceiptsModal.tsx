import { useEffect, useState } from 'react';
import axios from 'axios';
import { RiCheckDoubleLine, RiTimeLine } from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import { ProgressCircle } from '@/Components/boardui/components/base/progress/progress';

interface Reader {
    user_id: number;
    name: string;
    position: string;
    initials: string;
    read_at: string;
    profile_photo_url?: string | null;
}

interface Props {
    messageId: number | null;
    isOpen: boolean;
    onClose: () => void;
}

export default function ReadReceiptsModal({ messageId, isOpen, onClose }: Props) {
    const [readers, setReaders] = useState<Reader[]>([]);
    const [loading, setLoading] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen || !messageId) {
            setReaders([]);
            return;
        }

        let isMounted = true;
        setLoading(true);

        axios.get(route('chat.receipts', { messageId }))
            .then((res) => {
                if (isMounted) {
                    setReaders(res.data.readers || []);
                }
            })
            .catch((err) => {
                console.error('Failed to load read receipts', err);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isOpen, messageId]);

    return (
        <Modal
            isOpen={isOpen}
            onOpenChange={(open) => !open && onClose()}
            size="md"
            aria-label="Message Read Receipts"
        >
            <ModalHeader
                title="Message Read Receipts"
                description={`${readers.length} ${readers.length === 1 ? 'colleague has' : 'colleagues have'} seen this message`}
                icon={RiCheckDoubleLine}
            />
            <ModalBody className="max-h-80 overflow-y-auto divide-y divide-border p-2">
                {loading ? (
                    <div className="py-8 flex flex-col items-center justify-center text-muted-foreground gap-2">
                        <ProgressCircle isIndeterminate aria-label="Checking delivery status" size="sm" />
                        <span className="text-xs">Checking delivery status...</span>
                    </div>
                ) : readers.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                        <RiTimeLine className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                        <p className="text-xs font-medium">Not yet read by other colleagues</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                            Double checks ✓✓ will appear as soon as a colleague opens this chat.
                        </p>
                    </div>
                ) : (
                    readers.map((reader) => (
                        <div
                            key={reader.user_id}
                            className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-medium text-xs flex items-center justify-center shrink-0 shadow-sm">
                                    {reader.initials}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate">
                                        {reader.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {reader.position}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <Chip variant="caption" color="lime" className="text-[11px]">
                                    <RiCheckDoubleLine className="w-3 h-3" />
                                    <span>{reader.read_at}</span>
                                </Chip>
                            </div>
                        </div>
                    ))
                )}
            </ModalBody>
            <ModalFooter>
                <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    onClick={onClose}
                    className="w-full"
                >
                    Close
                </Button>
            </ModalFooter>
        </Modal>
    );
}
