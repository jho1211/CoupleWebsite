import { useEffect, useMemo, useState } from "react";
import { Alert, AppBar, Box, Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, Stack, TextField, Toolbar, Typography } from "@mui/material";
import AddLocationAltIcon from "@mui/icons-material/AddLocationAlt";
import { addRestaurant, deleteRestaurant, fetchRestaurants, searchRestaurantByName, updateRestaurant } from "../lib/api";
import MapboxMap from "./MapboxMap";
import RestaurantCard from "./RestaurantCard";
import AddRestaurantModal from "./AddRestaurantModal";
import EditRestaurantModal from "./EditRestaurantModal";

function sortRestaurants(items) {
  return [...items].sort((a, b) => {
    if (a.visited !== b.visited) {
      return Number(a.visited) - Number(b.visited);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export default function FoodApp() {
  const [restaurants, setRestaurants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState("");

  const [editItem, setEditItem] = useState(null);
  const [visitedDateOpen, setVisitedDateOpen] = useState(false);
  const [pendingVisitedItem, setPendingVisitedItem] = useState(null);
  const [visitedDateInput, setVisitedDateInput] = useState("");

  const sortedRestaurants = useMemo(() => sortRestaurants(restaurants), [restaurants]);

  // Initial load
  useEffect(() => {
    loadRestaurants();
  }, []);

  const loadRestaurants = async () => {
    try {
      setIsLoading(true);
      setError("");
      const data = await fetchRestaurants();
      setRestaurants(data.restaurants || []);
    } catch (err) {
      setError(`Failed to load restaurants: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const selectRestaurant = (id) => {
    setSelectedId(id);
    const element = document.getElementById(`restaurant-${id}`);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleLookup = async (nameQuery, setFormData) => {
    if (!nameQuery.trim()) return;
    setError("");
    setDuplicateWarning("");
    setIsSaving(true);

    try {
      const result = await searchRestaurantByName(nameQuery.trim());
      const top = result.candidates?.[0];
      if (!top) {
        setError("No restaurant found. You can enter details manually.");
        setFormData((p) => ({ ...p }));
        return;
      }

      setFormData({
        name: top.name || nameQuery,
        address: top.address || "",
        googleRating: top.googleRating ?? "",
        googleReviewCount: top.googleReviewCount ?? "",
        latitude: top.coordinates?.lat ?? "",
        longitude: top.coordinates?.lng ?? ""
      });
    } catch (err) {
      setError(`Lookup failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async (formData, onSuccess) => {
    setIsSaving(true);
    setError("");
    setDuplicateWarning("");

    try {
      await addRestaurant(formData);
      await loadRestaurants();
      onSuccess();
    } catch (err) {
      if (err.message.includes("DUPLICATE")) {
        setDuplicateWarning("Possible duplicate found. Add again to override.");
      } else {
        setError(`Failed to add: ${err.message}`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisited = async (item) => {
    if (!item.visited) {
      const today = new Date().toISOString().split("T")[0];
      const defaultDate = item.visitedDate ? new Date(item.visitedDate).toISOString().split("T")[0] : today;
      setPendingVisitedItem(item);
      setVisitedDateInput(defaultDate);
      setVisitedDateOpen(true);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      await updateRestaurant(item._id, { visited: false, visitedDate: null });
      await loadRestaurants();
    } catch (err) {
      setError(`Failed to update: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmVisitedDate = async () => {
    if (!pendingVisitedItem || !visitedDateInput) return;

    setIsSaving(true);
    setError("");
    try {
      await updateRestaurant(pendingVisitedItem._id, {
        visited: true,
        visitedDate: `${visitedDateInput}T00:00:00`
      });
      await loadRestaurants();
      setVisitedDateOpen(false);
      setPendingVisitedItem(null);
      setVisitedDateInput("");
    } catch (err) {
      setError(`Failed to update visit date: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRatingChange = async (id, rating) => {
    setIsSaving(true);
    setError("");
    try {
      await updateRestaurant(id, { userRating: rating });
      await loadRestaurants();
    } catch (err) {
      setError(`Failed to update rating: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this restaurant?")) return;

    setIsSaving(true);
    setError("");
    try {
      await deleteRestaurant(id);
      await loadRestaurants();
      if (selectedId === id) {
        setSelectedId("");
      }
    } catch (err) {
      setError(`Failed to delete: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditOpen = (item) => {
    setEditItem({
      ...item,
      coordinates: {
        lat: item.coordinates?.lat ?? 49.2827,
        lng: item.coordinates?.lng ?? -123.1207
      }
    });
  };

  const handleEditSave = async () => {
    if (!editItem) return;

    setIsSaving(true);
    setError("");
    try {
      await updateRestaurant(editItem._id, {
        name: editItem.name,
        address: editItem.address,
        googleRating: Number(editItem.googleRating) || 0,
        googleReviewCount: Number(editItem.googleReviewCount) || 0,
        userRating: editItem.userRating === "" ? null : Number(editItem.userRating),
        coordinates: {
          lat: Number(editItem.coordinates.lat),
          lng: Number(editItem.coordinates.lng)
        }
      });
      await loadRestaurants();
      setEditItem(null);
    } catch (err) {
      setError(`Failed to save: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Box sx={{ pb: 6 }}>
      <AppBar position="sticky" color="transparent" elevation={0} sx={{ backdropFilter: "blur(8px)" }}>
        <Toolbar sx={{ display: "flex", justifyContent: "center" }}>
          <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center" }}>
            Helen and Jeff's Foodie Era
          </Typography>
        </Toolbar>
      </AppBar>

      {isSaving && <LinearProgress />}

      <Container maxWidth="sm" sx={{ pt: 2 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box sx={{ borderRadius: 4, mb: 2, overflow: "hidden" }}>
          <MapboxMap restaurants={sortedRestaurants} selectedId={selectedId} onSelect={selectRestaurant} />
        </Box>

        <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
          <Button 
            variant="contained" 
            startIcon={<AddLocationAltIcon />} 
            onClick={() => setAddOpen(true)}
          >
            Add Restaurant
          </Button>
        </Box>

        {isLoading ? (
          <Typography>Loading restaurants...</Typography>
        ) : (
          <Stack spacing={1.25}>
            {sortedRestaurants.length === 0 ? (
              <Typography color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
                No restaurants added yet. Click the Add button to get started.
              </Typography>
            ) : (
              sortedRestaurants.map((item) => (
                <RestaurantCard
                  key={item._id}
                  item={item}
                  isSelected={selectedId === item._id}
                  onSelect={selectRestaurant}
                  onToggleVisited={handleToggleVisited}
                  onEdit={handleEditOpen}
                  onDelete={handleDelete}
                  onRatingChange={handleRatingChange}
                  isSaving={isSaving}
                />
              ))
            )}
          </Stack>
        )}
      </Container>

      <AddRestaurantModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setDuplicateWarning("");
          setError("");
        }}
        onLookup={handleLookup}
        onCreate={handleCreate}
        isSaving={isSaving}
        error={error}
        duplicateWarning={duplicateWarning}
      />

      <EditRestaurantModal
        open={Boolean(editItem)}
        item={editItem}
        onClose={() => setEditItem(null)}
        onSave={setEditItem}
        isSave={handleEditSave}
        isSaving={isSaving}
      />

      <Dialog
        open={visitedDateOpen}
        onClose={() => {
          setVisitedDateOpen(false);
          setPendingVisitedItem(null);
          setVisitedDateInput("");
        }}
        fullWidth
      >
        <DialogTitle>When did you visit?</DialogTitle>
        <DialogContent>
          <TextField
            type="date"
            label="Visited Date"
            value={visitedDateInput}
            onChange={(event) => setVisitedDateInput(event.target.value)}
            fullWidth
            InputLabelProps={{ shrink: true }}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setVisitedDateOpen(false);
              setPendingVisitedItem(null);
              setVisitedDateInput("");
            }}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={handleConfirmVisitedDate} disabled={!visitedDateInput || isSaving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
