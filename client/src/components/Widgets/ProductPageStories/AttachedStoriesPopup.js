// React Imports
import React, { useState, useEffect, useRef } from "react";

// Shopify Imports
import { XIcon, SearchIcon } from "@shopify/polaris-icons";
import { Icon, Text, Card, IndexTable, Checkbox, useIndexResourceState, Button, Scrollable, TextField, Badge } from "@shopify/polaris";

const AttachedStoriesPopup = ({ stories, isAttachedReelPopupOpen, setIsAttachedReelPopupOpen, onSelectionChange, initialSelectedIds, setPassData = () => { }, reelPagination, getReels }) => {

    // State
    const [selectedStories, setSelectedStories] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const timeoutRef = useRef(null);

    const hideModal = () => {
        setIsAttachedReelPopupOpen(false);
        setSelectedStories([]);
        setSelectedIds([]);
    };

    useEffect(() => {
        if (isAttachedReelPopupOpen) {
            setSelectedIds(initialSelectedIds || []);
            const updatedSelectedReels = stories.filter((prev) =>
                (initialSelectedIds || []).includes(prev._id)
            );
            setSelectedStories(stories);
        }
    }, [isAttachedReelPopupOpen, initialSelectedIds, stories]);

    const resourceName = { singular: "stories", plural: "stories" };

    const { selectedResources, allResourcesSelected, handleSelectionChange } = useIndexResourceState(stories);

    const handleCheckboxChange = (id) => {
        setSelectedIds([id]);

        const updatedSelectedReels = stories.filter((reel) => reel._id === id);
        setSelectedStories(updatedSelectedReels);
    };

    const handleSelect = async () => {
        if (onSelectionChange) {
            await onSelectionChange(selectedStories);

            setPassData(true);
        }
        hideModal();
    };

    const handleFormChange = (value) => {
        setSearchQuery(value);
    };

    useEffect(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        
        timeoutRef.current = setTimeout(() => {
            getReels(1, searchQuery);
        }, 1000);
    }, [searchQuery])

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
                <Text variant="headingLg" as="h6">
                    No Stories Found
                </Text>
            </div>
        </div>
    );

    const rowMarkup =
        Array.isArray(stories) && stories?.length > 0
            ? stories?.map(
                ({ _id, title, status }, index) => (
                    <IndexTable.Row
                        id={_id}
                        key={_id}
                        selected={selectedResources.includes(_id)}
                        position={index}
                        onClick={() => handleCheckboxChange(_id)}
                    >
                        <IndexTable.Cell className="table-checkbox-cell">
                            <div onClick={(event) => event.stopPropagation()}>
                                <Checkbox checked={selectedIds.includes(_id)} onChange={() => handleCheckboxChange(_id)} />
                            </div>
                        </IndexTable.Cell>
                        <IndexTable.Cell>
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    rowGap: "4px",
                                }}
                            >
                                {title}
                            </div>
                        </IndexTable.Cell>
                        <IndexTable.Cell>
                            {status === "Draft" ?
                                <Badge>Draft</Badge>
                                :
                                <Badge tone="info">Published</Badge>
                            }
                        </IndexTable.Cell>
                    </IndexTable.Row>
                )
            )
            : null;

    return (
        <div>
            {isAttachedReelPopupOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-content">
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    Select Stories Playlist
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
                                            placeholder="Filter by storie title"
                                            onChange={handleFormChange}
                                            prefix={<Icon source={SearchIcon} tone="base" />}
                                            autoComplete="off"
                                        />
                                    </div>
                                    <Scrollable shadow style={{ height: "400px" }} focusable>
                                        <IndexTable
                                            resourceName={resourceName}
                                            itemCount={stories.length}
                                            selectedItemsCount={allResourcesSelected ? "All" : selectedResources.length}
                                            onSelectionChange={handleSelectionChange}
                                            headings={[{ title: "" }, { title: "Stories" }, { title: "Status" }]}
                                            emptyState={<EmptyState />}
                                            selectable={false}
                                            pagination={
                                                (reelPagination?.totalCount || reelPagination?.totalRecords) > 10 ? {
                                                    hasNext: (reelPagination?.page || reelPagination?.currentPage) < (reelPagination?.totalPages),
                                                    hasPrevious: (reelPagination?.page || reelPagination?.currentPage) > 1,
                                                    onNext: () => {
                                                        getReels((reelPagination?.page || reelPagination?.currentPage) + 1, searchQuery)
                                                    },
                                                    onPrevious: () => {
                                                        getReels((reelPagination?.page || reelPagination?.currentPage) - 1, searchQuery)
                                                    }
                                                }
                                                    : null
                                            }
                                        >
                                            {rowMarkup}
                                        </IndexTable>
                                    </Scrollable>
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
            )}
        </div>
    );
};

export default AttachedStoriesPopup;