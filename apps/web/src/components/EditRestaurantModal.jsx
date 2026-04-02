import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";

export default function EditRestaurantModal({
  open,
  item,
  onClose,
  onSave,
  isSave,
  isSaving
}) {
  if (!item) return null;

  const handleChange = (field, value) => {
    if (field === "coordinates") {
      onSave((p) => ({ ...p, coordinates: { ...p.coordinates, ...value } }));
    } else {
      onSave((p) => ({ ...p, [field]: value }));
    }
  };

  // Frontend validation for latitude/longitude
  const isValidCoordinates = () => {
    const lat = Number(item.coordinates.lat);
    const lng = Number(item.coordinates.lng);
    return !isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Edit Restaurant</DialogTitle>
      <DialogContent>
        <Stack spacing={1.25} sx={{ mt: 0.75 }}>
          <TextField
            label="Name"
            value={item.name}
            onChange={(event) => handleChange("name", event.target.value)}
            fullWidth
          />
          <TextField
            label="Address"
            value={item.address}
            onChange={(event) => handleChange("address", event.target.value)}
            fullWidth
            multiline
            rows={2}
          />
          <Stack direction="row" spacing={1}>
            <TextField
              label="Google Rating"
              value={item.googleRating}
              onChange={(event) => handleChange("googleRating", event.target.value)}
              type="number"
              inputProps={{ step: 0.1, min: 0, max: 5 }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Review Count"
              value={item.googleReviewCount}
              onChange={(event) => handleChange("googleReviewCount", event.target.value)}
              type="number"
              inputProps={{ min: 0 }}
              sx={{ flex: 1 }}
            />
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField
              label="Latitude"
              value={item.coordinates.lat}
              onChange={(event) => handleChange("coordinates", { lat: event.target.value })}
              type="number"
              inputProps={{ step: 0.0001, min: -90, max: 90 }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Longitude"
              value={item.coordinates.lng}
              onChange={(event) => handleChange("coordinates", { lng: event.target.value })}
              type="number"
              inputProps={{ step: 0.0001, min: -180, max: 180 }}
              sx={{ flex: 1 }}
            />
          </Stack>
          {item.visited && (
            <TextField
              label="Your Rating"
              value={item.userRating ?? ""}
              onChange={(event) => handleChange("userRating", event.target.value ? Number(event.target.value) : null)}
              type="number"
              inputProps={{ step: 0.5, min: 0, max: 5 }}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={isSave}
          disabled={isSaving || !item.name.trim() || !item.address.trim() || !isValidCoordinates()}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
