import React, {createContext, useContext, useState, useEffect, useRef} from "react";
import firestoreService from "../../utils/firebase";
import {useItineraries, ALL_ITINERARIES_ID} from "../ItineraryContext";

// Type pins are scoped per itinerary (like place pins) rather than global, so
// pinning a type while looking at one itinerary doesn't pin it everywhere.
const PIN_COLLECTION_NAME = "prefs";
const PIN_DOCUMENT_ID = "typePins";
const TypeContext = createContext();

export const useTypes = () => {
  const context = useContext(TypeContext);
  if (!context) {
    throw new Error("useTypes must be used within a TypeProvider");
  }
  return context;
};

// There are no built-in types — every itinerary starts with none. Types live
// in an itineraries/{id}/types subcollection (so a type is visible to
// display for anyone the itinerary is shared with, without a separate sync
// step — a guest/editor still sees the real icon/color/label on places in a
// shared itinerary), but they're *managed* as a personal, cross-itinerary
// library: a type "belongs" to whichever of your own itineraries you've
// checked it into. Only itineraries you *own* ever show up as
// checkable/manageable targets — editors and guests on a shared itinerary
// can use its existing types on places, but can't create, rename, or
// reassign them, and that itinerary's types never show up in their own "My
// Types" library. (Only the owner manages types, for now — worth revisiting
// if editors need more control later.)
const MANAGEABLE_ROLES = ["owner"];

export const TypeProvider = ({children}) => {
  const {itineraries, currentItineraryId, getRole} = useItineraries();
  const [pinsByItinerary, setPinsByItinerary] = useState({});
  // itineraryId -> {typeKey: {label, icon, color, createdAt}}
  const [typesByItinerary, setTypesByItinerary] = useState({});
  const pinsUnsubscribeRef = useRef(null);
  // itineraryId -> unsubscribe, one listener per itinerary the user is a
  // member of — same per-itinerary subscription pattern as PlaceContext.
  const bucketsRef = useRef(new Map());
  const pinScope = currentItineraryId || "__unscoped__";

  // Per-itinerary type pins, stored in the user's own space (like itinerary
  // pins) so pinning a type in one itinerary never affects other members or
  // other itineraries.
  useEffect(() => {
    if (!firestoreService.isInitialized()) return;
    pinsUnsubscribeRef.current = firestoreService.subscribeToDocument(
      PIN_COLLECTION_NAME,
      PIN_DOCUMENT_ID,
      (data) => {
        setPinsByItinerary(data?.pins || {});
      }
    );
    return () => {
      if (pinsUnsubscribeRef.current) {
        pinsUnsubscribeRef.current();
      }
    };
  }, []);

  useEffect(() => {
    const buckets = bucketsRef.current;
    const currentIds = new Set(itineraries.map((it) => it.id));

    for (const id of currentIds) {
      if (buckets.has(id)) continue;
      buckets.set(
        id,
        firestoreService.subscribeToItineraryTypes(id, (data) => {
          const map = {};
          (data || []).forEach(({id: typeKey, ...rest}) => {
            map[typeKey] = rest;
          });
          setTypesByItinerary((prev) => ({...prev, [id]: map}));
        })
      );
    }

    for (const id of Array.from(buckets.keys())) {
      if (currentIds.has(id)) continue;
      buckets.get(id)?.();
      buckets.delete(id);
      setTypesByItinerary((prev) => {
        if (!(id in prev)) return prev;
        const next = {...prev};
        delete next[id];
        return next;
      });
    }
  }, [itineraries]);

  useEffect(() => {
    return () => {
      bucketsRef.current.forEach((unsubscribe) => unsubscribe?.());
      bucketsRef.current.clear();
    };
  }, []);

  const findItinerary = (itineraryId) =>
    itineraries.find((it) => it.id === itineraryId);

  const applyPins = (typesMap, scope) => {
    const scopePins = pinsByItinerary[scope] || {};
    const merged = {};
    for (const [key, data] of Object.entries(typesMap)) {
      const pinnedAt = scopePins[key] || null;
      merged[key] = {...data, pinned: !!pinnedAt, pinnedAt: pinnedAt || undefined};
    }
    return merged;
  };

  const rawTypesForItinerary = (itineraryId) => {
    return {...(typesByItinerary[itineraryId] || {})};
  };

  const rawTypesForItineraries = (itineraryIds) => {
    const merged = {};
    for (const id of itineraryIds || []) {
      Object.assign(merged, typesByItinerary[id] || {});
    }
    return merged;
  };

  // Types for one specific itinerary — used wherever a type is being
  // created/edited/deleted/browsed for a single, known itinerary.
  const getTypesForItinerary = (itineraryId) =>
    applyPins(rawTypesForItinerary(itineraryId), itineraryId || "__unscoped__");

  // Union across several itineraries at once — used for the virtual "All"
  // list and for adding a place to multiple itineraries in one go, where no
  // single itinerary is "the" owner of the type list being shown.
  const getTypesForItineraries = (itineraryIds) =>
    applyPins(rawTypesForItineraries(itineraryIds), pinScope);

  // Convenience default for call sites that don't target a specific
  // itinerary explicitly — resolves against whichever itinerary is
  // currently selected on the map, unioning across every itinerary while
  // viewing the virtual "All" list. Favorites gets the same union treatment:
  // it aggregates starred places from any itinerary (by favorite flag, not
  // itineraryId), so a place keeps showing the type it already has in its
  // own itinerary instead of falling back to "Other" just because Favorites'
  // own (usually empty) types map doesn't happen to share that key.
  const getAllTypes = () => {
    const current = findItinerary(currentItineraryId);
    if (currentItineraryId === ALL_ITINERARIES_ID || current?.isFavorites) {
      return getTypesForItineraries(itineraries.map((it) => it.id));
    }
    return getTypesForItinerary(currentItineraryId);
  };

  // Itineraries the current user can check a type into — owner or editor
  // role, excluding the virtual "All" entry which isn't a real itinerary.
  const getManageableItineraries = () =>
    itineraries.filter((it) => !it.isAll && MANAGEABLE_ROLES.includes(getRole(it)));

  // The personal type library: every distinct type across every itinerary
  // the user can manage, grouped by (key, label, icon, color) so two
  // independently-created same-name types with different looks never merge
  // into one row by accident. Each entry lists which of the user's
  // manageable itineraries currently have it checked.
  const getMyTypeLibrary = () => {
    const groups = new Map();
    for (const itinerary of getManageableItineraries()) {
      for (const [key, data] of Object.entries(typesByItinerary[itinerary.id] || {})) {
        const identity = [key, data.label, data.icon, data.color].join(" ");
        let group = groups.get(identity);
        if (!group) {
          group = {
            key,
            label: data.label,
            icon: data.icon,
            color: data.color,
            itineraryIds: [],
          };
          groups.set(identity, group);
        }
        group.itineraryIds.push(itinerary.id);
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      (a.label || "").localeCompare(b.label || "")
    );
  };

  // Applies a checkbox selection: adds the type to newly-checked itineraries
  // and removes it from newly-unchecked ones. `onRemovedFromItinerary`, if
  // given, is called for each itinerary a type was removed from — callers
  // that also have place data (TypeContext deliberately doesn't) use it to
  // reassign any places that used the type rather than leaving them orphaned.
  const setTypeItineraries = async (
    typeKey,
    typeData,
    nextItineraryIds,
    prevItineraryIds,
    onRemovedFromItinerary
  ) => {
    const next = new Set(nextItineraryIds);
    const prev = new Set(prevItineraryIds);
    const toAdd = [...next].filter((id) => !prev.has(id));
    const toRemove = [...prev].filter((id) => !next.has(id));
    if (toAdd.length) {
      await addCustomType(typeKey, typeData, toAdd);
    }
    for (const id of toRemove) {
      await deleteCustomType(typeKey, id);
      if (onRemovedFromItinerary) {
        await onRemovedFromItinerary(id);
      }
    }
  };

  // itineraryIds may be a single id or an array — a newly created type is
  // written into every itinerary it should be usable in (e.g. every
  // itinerary a place is being added to at once).
  const addCustomType = async (typeKey, typeData, itineraryIds) => {
    const targets = (Array.isArray(itineraryIds) ? itineraryIds : [itineraryIds]).filter(
      Boolean
    );
    const newTypeData = {...typeData, createdAt: new Date().toISOString()};
    await Promise.all(
      targets.map((id) => firestoreService.setItineraryType(id, typeKey, newTypeData))
    );
  };

  const updateCustomType = async (typeKey, updates, itineraryId) => {
    await firestoreService.updateItineraryType(itineraryId, typeKey, updates);
  };

  const deleteCustomType = async (typeKey, itineraryId) => {
    await firestoreService.deleteItineraryType(itineraryId, typeKey);
  };

  // Pin/unpin a type for a given itinerary. Defaults to whichever itinerary
  // is currently selected, so existing callers that don't track a specific
  // itinerary (the map's type filter chips) keep working unchanged. The pin
  // is stored as the timestamp it happened, not just a boolean, so pinned
  // types can be ordered by pin time instead of by creation date (which
  // used to make pinning an old type jump it into the middle of the
  // already-pinned ones).
  const toggleTypePinned = async (typeKey, itineraryId) => {
    const scope = itineraryId || pinScope;
    const scopePins = pinsByItinerary[scope] || {};
    const isPinned = !!scopePins[typeKey];
    const newScopePins = {
      ...scopePins,
      [typeKey]: isPinned ? false : new Date().toISOString(),
    };
    const newPinsByItinerary = {...pinsByItinerary, [scope]: newScopePins};
    setPinsByItinerary(newPinsByItinerary);
    try {
      await firestoreService.setDocument(PIN_COLLECTION_NAME, PIN_DOCUMENT_ID, {
        pins: newPinsByItinerary,
      });
    } catch (error) {
      setPinsByItinerary(pinsByItinerary);
      console.error("Error saving type pin:", error);
      throw error;
    }
  };

  return (
    <TypeContext.Provider
      value={{
        getAllTypes,
        getTypesForItinerary,
        getTypesForItineraries,
        getManageableItineraries,
        getMyTypeLibrary,
        setTypeItineraries,
        addCustomType,
        updateCustomType,
        deleteCustomType,
        toggleTypePinned,
      }}
    >
      {children}
    </TypeContext.Provider>
  );
};
