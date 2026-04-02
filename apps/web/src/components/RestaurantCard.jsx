import { Box, Card, CardContent, Checkbox, Divider, IconButton, Rating, Stack, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditIcon from "@mui/icons-material/Edit";

export default function RestaurantCard({
  item,
  isSelected,
  onSelect,
  onToggleVisited,
  onEdit,
  onDelete,
  onRatingChange,
  isSaving
}) {
  const formattedDate = item.visitedDate ? new Date(item.visitedDate).toLocaleDateString() : null;

  return (
    <Card
      id={`restaurant-${item._id}`}
      sx={{
        borderRadius: 4,
        border: isSelected ? "2px solid #7f5ab5" : "2px solid transparent",
        cursor: "pointer",
        transition: "border-color 0.2s"
      }}
      onClick={() => onSelect(item._id)}
    >
      <CardContent>
        <Stack direction="row" alignItems="start" justifyContent="space-between" spacing={1.5}>
          {/* Checkbox on the left */}
          <Checkbox
            checked={Boolean(item.visited)}
            onChange={() => onToggleVisited(item)}
            onClick={(event) => event.stopPropagation()}
            disabled={isSaving}
            sx={{ mt: 0.5 }}
          />

          {/* Restaurant details in the middle */}
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {item.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Google {item.googleRating} ★ ({item.googleReviewCount} reviews)
            </Typography>
            <Typography variant="body2">{item.address}</Typography>

            {item.visited && formattedDate && (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                Visited: {formattedDate}
              </Typography>
            )}

            
            {item.visited && <Divider sx={{ my: 1 }} />}

            {item.visited && (
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Typography variant="body2">Your rating:</Typography>
                <Rating
                  precision={0.5}
                  max={5}
                  value={item.userRating ?? 0}
                  onChange={(_, value) => {
                    if (onRatingChange) {
                      onRatingChange(item._id, value);
                    }
                  }}
                  onClick={(event) => event.stopPropagation()}
                  disabled={isSaving}
                />
              </Stack>
            )}
          </Box>

          {/* Edit/Delete buttons on the right */}
          <Stack direction="row" spacing={0.5}>
            <IconButton
              aria-label="edit"
              size="small"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(item);
              }}
              disabled={isSaving}
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label="delete"
              size="small"
              color="error"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(item._id);
              }}
              disabled={isSaving}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
