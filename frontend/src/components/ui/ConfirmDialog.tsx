import React from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?: 'primary' | 'danger' | 'success';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmColor = 'primary',
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal open={open} onClose={onCancel}>
      <ModalDialog variant="outlined" role="alertdialog" sx={{ maxWidth: 440, width: '92%' }}>
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>{title}</DialogTitle>
        <DialogContent sx={{ fontSize: '0.875rem', lineHeight: 1.55 }}>
          {description}
        </DialogContent>
        <DialogActions>
          <Button variant="solid" color={confirmColor} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
          <Button variant="plain" color="neutral" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
        </DialogActions>
      </ModalDialog>
    </Modal>
  );
};
