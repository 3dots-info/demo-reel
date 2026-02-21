// React Imports
import React, { useState, useEffect } from "react";

// Shopify Imports
import { XIcon, SearchIcon } from "@shopify/polaris-icons";
import { Icon, Text, Card, IndexTable, Checkbox, useIndexResourceState, Button, Scrollable, TextField, Spinner } from "@shopify/polaris";

// Image
import placeholderimage from "../../../assets/placeholderimage.png";

const AttachedCollectionPop = ({ loading, collection, isAttachedCollectionPopupOpen, setIsAttachedCollectionPopupOpen, onSelectionChange, initialSelectedIds, collectionPagination, setCollectionPagination, getCollections, searchQuery, setSearchQuery }) => {

    // State
    const [selectedCollection, setSelectedCollection] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);

    const hideModal = () => {
        setIsAttachedCollectionPopupOpen(false);
        setSelectedCollection([]);
        setSelectedIds([]);
        setCollectionPagination({});
        setSearchQuery("")
    };

    useEffect(() => {
        if (isAttachedCollectionPopupOpen) {
            setSelectedIds((prevSelectedIds) => {
                const newIds = collection.map((reel) => reel.id);
                const mergedIds = [...new Set([...prevSelectedIds, ...initialSelectedIds])];

                return mergedIds.filter((id) => newIds.includes(id) || initialSelectedIds.includes(id));
            });

            setSelectedCollection((prevSelectedCollection) => {
                const newSelectedCollection = collection.filter((reel) =>
                    selectedIds.includes(reel.id) || initialSelectedIds.includes(reel.id)
                );
                return [...new Set([...prevSelectedCollection, ...newSelectedCollection])];
            });
        }
    }, [isAttachedCollectionPopupOpen, initialSelectedIds, collection]);

    const resourceName = { singular: "reel", plural: "collection" };

    const { selectedResources, allResourcesSelected, handleSelectionChange } = useIndexResourceState(collection);

    const handleCheckboxChange = (id) => {
        setSelectedIds((prevSelectedIds) => {
            const updatedSelectedIds = prevSelectedIds.includes(id)
                ? prevSelectedIds.filter((reelId) => reelId !== id)
                : [...prevSelectedIds, id];

            setSelectedCollection((prevSelectedCollection) => {
                const newSelected = collection.find((reel) => reel.id === id);
                return updatedSelectedIds.includes(id)
                    ? [...prevSelectedCollection, newSelected]
                    : prevSelectedCollection.filter((reel) => reel.id !== id);
            });

            return updatedSelectedIds;
        });
    };

    const handleSelect = async () => {
        if (onSelectionChange) {
            await onSelectionChange(selectedCollection);
        }
        setSelectedCollection([]);
        setSelectedIds([]);
        hideModal();
    };

    const EmptyState = () => (
        <div
            style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "280px",
            }}
        >
            <div style={{ width: "306px", textAlign: "center" }}>
                {/* <div style={{ width: "200px", height: "200px", margin: "0 auto" }}>
                    <img alt="" width="100%" height="100%" style={{ objectFit: "cover" }} />
                </div> */}
                <Text variant="headingLg" as="h6">
                    No Collection Found
                </Text>
            </div>
        </div>
    );

    const rowMarkup =
        Array.isArray(collection) && collection?.length > 0
            ? collection?.map(
                (v, index) => (
                    <IndexTable.Row
                        id={v.id}
                        key={v.id}
                        selected={selectedResources.includes(v.id)}
                        position={index}
                        onClick={() => handleCheckboxChange(v.id)}
                    >
                        <IndexTable.Cell className="table-checkbox-cell">
                            <div onClick={(event) => event.stopPropagation()}>
                                <Checkbox checked={selectedIds.includes(v.id)} onChange={() => handleCheckboxChange(v.id)} />
                            </div>
                        </IndexTable.Cell>
                        <IndexTable.Cell>
                            <div
                                style={{ display: "flex", alignItems: "center", gap: "7px" }}
                            >
                                <div style={{ width: "50px", height: "50px" }}>
                                    <img
                                        src={v.image === null ? placeholderimage : v.image?.src}
                                        alt="Example"
                                        style={{ width: "100%", borderRadius: "4px" }}
                                    />
                                </div>
                                <div
                                    style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        rowGap: "4px",
                                    }}
                                >
                                    {v.title}
                                </div>
                            </div>
                        </IndexTable.Cell>
                    </IndexTable.Row>
                )
            )
            : null;

    return (
        <div>
            {isAttachedCollectionPopupOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-content">
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    Add Collections
                                </Text>
                                <div className="close-btn" onClick={hideModal}>
                                    <Icon source={XIcon} tone="base" />
                                </div>
                            </div>
                            <div className="modal-body">
                                <Card padding={0}>
                                    <div style={{ padding: "16px" }}>
                                        <TextField
                                            value={searchQuery}
                                            placeholder="Search collections"
                                            onChange={setSearchQuery}
                                            prefix={<Icon source={SearchIcon} tone="base" />}
                                            autoComplete="off"
                                        />
                                    </div>
                                    {loading === "collection" ? (
                                        <div style={{
                                            height: "400px",
                                            display: "flex",
                                            justifyContent: "center",
                                            alignItems: "center"
                                        }}>
                                            <Spinner size="large" />
                                        </div>
                                        ) : (
                                        <Scrollable shadow style={{ height: "400px" }} focusable>
                                            <IndexTable
                                                resourceName={resourceName}
                                                itemCount={collection.length}
                                                selectedItemsCount={allResourcesSelected ? "All" : selectedResources.length}
                                                onSelectionChange={handleSelectionChange}
                                                headings={[{ title: "" }, { title: "Collection" }]}
                                                emptyState={<EmptyState />}
                                                selectable={false}
                                                pagination={{
                                                    hasNext: collectionPagination?.hasNextPage,
                                                    hasPrevious: collectionPagination?.hasPreviousPage,
                                                    onNext: () => {
                                                        getCollections(true, collectionPagination?.endCursor)
                                                    },
                                                    onPrevious: () => {
                                                        getCollections(false, collectionPagination?.startCursor)
                                                    }
                                                }}
                                            >
                                                {rowMarkup}
                                            </IndexTable>
                                        </Scrollable>
                                    )}
                                </Card>
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "end",
                                    padding: "16px",
                                    borderTop: "1px solid #e3e3e3",
                                }}
                            >
                                <Button onClick={handleSelect}>Select</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )
            }
        </div >
    );
};

export default AttachedCollectionPop;