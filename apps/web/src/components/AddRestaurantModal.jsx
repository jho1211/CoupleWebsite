import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";

const emptyForm = {
  name: "",
  address: "",
  googleRating: "",
  googleReviewCount: "",
  latitude: "",
  longitude: ""
};

export default function AddRestaurantModal({
  open,
  onClose,
  onLookup,
  onCreate,
  isSaving,
  error,
  duplicateWarning
}) {
  const [nameQuery, setNameQuery] = useState("");
  const [formData, setFormData] = useState(emptyForm);
  const [allowDuplicate, setAllowDuplicate] = useState(false);

  const handleClose = () => {
    setNameQuery("");
    setFormData(emptyForm);
    setAllowDuplicate(false);
    onClose();
  };

  const handleLookup = async () => {
    if (!nameQuery.trim()) return;
    await onLookup(nameQuery.trim(), setFormData);
  };

  const handleCreate = async () => {
    // Frontend validation
    const trimmedName = formData.name.trim();
    const trimmedAddress = formData.address.trim();

    if (trimmedName.length < 2) {
      alert("Restaurant name must be at least 2 characters");
      return;
    }

    if (trimmedAddress.length < 5) {
      alert("Address must be at least 5 characters");
      return;
    }

    const lat = Number(formData.latitude);
    const lng = Number(formData.longitude);

    if (isNaN(lat) || isNaN(lng)) {
      alert("Coordinates must be valid numbers");
      return;
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      alert("Coordinates out of valid geographic range");
      return;
    }

    await onCreate(
      {
        name: trimmedName,
        address: trimmedAddress,
        googleRating: Number(formData.googleRating) || 0,
        googleReviewCount: Number(formData.googleReviewCount) || 0,
        coordinates: { lat, lng },
        allowDuplicate
      },
      handleClose
    );
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth>
      <DialogTitle>Add Restaurant</DialogTitle>
      <DialogContent>
        <Stack spacing={1.25} sx={{ mt: 0.75 }}>
          <TextField
            label="Restaurant Name"
            value={nameQuery}
            onChange={(event) => setNameQuery(event.target.value)}
            placeholder="Type restaurant name..."
            fullWidth
          />
          <Button variant="outlined" onClick={handleLookup} disabled={isSaving || !nameQuery.trim()}>
            Lookup with Google Places
          </Button>

          {duplicateWarning && (
            <Typography variant="body2" color="warning.main" sx={{ p: 1, bgcolor: "warning.light", borderRadius: 1 }}>
              {duplicateWarning}
            </Typography>
          )}

          <TextField
            label="Name"
            value={formData.name}
            onChange={(event) => setFormData((p) => ({ ...p, name: event.target.value }))}
            fullWidth
          />
          <TextField
            label="Address"
            value={formData.address}
            onChange={(event) => setFormData((p) => ({ ...p, address: event.target.value }))}
            fullWidth
            multiline
            rows={2}
          />
          <Stack direction="row" spacing={1}>
            <TextField
              label="Google Rating"
              value={formData.googleRating}
              onChange={(event) => setFormData((p) => ({ ...p, googleRating: event.target.value }))}
              type="number"
              inputProps={{ step: 0.1, min: 0, max: 5 }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Review Count"
              value={formData.googleReviewCount}
              onChange={(event) => setFormData((p) => ({ ...p, googleReviewCount: event.target.value }))}
              type="number"
              inputProps={{ min: 0 }}
              sx={{ flex: 1 }}
            />
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField
              label="Latitude"
              value={formData.latitude}
              onChange={(event) => setFormData((p) => ({ ...p, latitude: event.target.value }))}
              type="number"
              inputProps={{ step: 0.0001, min: -90, max: 90 }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Longitude"
              value={formData.longitude}
              onChange={(event) => setFormData((p) => ({ ...p, longitude: event.target.value }))}
              type="number"
              inputProps={{ step: 0.0001, min: -180, max: 180 }}
              sx={{ flex: 1 }}
            />
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Checkbox checked={allowDuplicate} onChange={(event) => setAllowDuplicate(event.target.checked)} />
            <Typography variant="body2">Allow duplicate if warning appears</Typography>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button variant="contained" onClick={handleCreate} disabled={isSaving || !formData.name.trim() || !formData.address.trim()}>
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
}
