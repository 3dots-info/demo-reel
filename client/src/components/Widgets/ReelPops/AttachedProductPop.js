// React Imports
import React, { useState, useEffect } from "react";

// Shopify Imports
import { XIcon, SearchIcon } from "@shopify/polaris-icons";
import { Icon, Text, Card, IndexTable, Checkbox, useIndexResourceState, Button, Scrollable, TextField } from "@shopify/polaris";
import placeholderimage from "../../../assets/placeholderimage.png"

const AttachedProductPop = ({ reels, isAttachedProductPopupOpen, setIsAttachedProductPopupOpen, onSelectionChange, initialSelectedIds, setPageProduct, productPagination, setPassData = () => { }, searchQuery, setSearchQuery, singleSelect = false }) => {

    // State
    const [selectedReels, setSelectedReels] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);

    const hideModal = () => {
        setIsAttachedProductPopupOpen(false);
        setSelectedReels([]);
        setSelectedIds([]);
        setPageProduct(1)
    };

    useEffect(() => {
        if (isAttachedProductPopupOpen) {
            setSelectedIds((prevSelectedIds) => {
                const newIds = reels.map((reel) => reel.id);
                const mergedIds = [...new Set([...prevSelectedIds, ...initialSelectedIds])];

                return mergedIds.filter((id) => newIds.includes(id) || initialSelectedIds.includes(id));
            });

            setSelectedReels((prevSelectedProduct) => {
                const newSelectedProduct = reels.filter((reel) =>
                    selectedIds.includes(reel.id) || initialSelectedIds.includes(reel.id)
                );
                return [...new Set([...prevSelectedProduct, ...newSelectedProduct])];
            });
        }
    }, [isAttachedProductPopupOpen, initialSelectedIds, reels]);

    const { selectedResources, allResourcesSelected, handleSelectionChange } = useIndexResourceState(reels);

    const handleCheckboxChange = (id) => {
        if(singleSelect) {
            setSelectedIds([id])
            setSelectedReels(reels.filter((reel) => reel.id === id));
        } else {
            setSelectedIds((prevSelectedIds) => {
                const updatedSelectedIds = prevSelectedIds.includes(id)
                    ? prevSelectedIds.filter((reelId) => reelId !== id)
                    : [...prevSelectedIds, id];
    
                setSelectedReels((prevSelectedCollection) => {
                    const newSelected = reels.find((reel) => reel.id === id);
                    return updatedSelectedIds.includes(id)
                        ? [...prevSelectedCollection, newSelected]
                        : prevSelectedCollection.filter((reel) => reel.id !== id);
                });
    
                return updatedSelectedIds;
            });
        }

    };

    const handleSelect = async () => {
        if (onSelectionChange) {
            await onSelectionChange(selectedReels);
            setPassData(true);
        }
        setSelectedReels([]);
        setSelectedIds([]);
        hideModal();
        setPageProduct(1)
    };

    const handleFormChange = (value) => {
        setPageProduct(1)
        setSearchQuery(value);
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
                <Text variant="headingLg" as="h6">
                    No Product Found
                </Text>
            </div>
        </div>
    );

    const rowMarkup =
        Array.isArray(reels) && reels?.length > 0
            ? reels?.map(
                ({ id, imageUrl, title }, index) => (
                    <IndexTable.Row
                        id={id}
                        key={id}
                        selected={selectedResources.includes(id)}
                        position={index}
                        onClick={() => handleCheckboxChange(id)}
                    >
                        <IndexTable.Cell className="table-checkbox-cell">
                            <div onClick={(event) => event.stopPropagation()}>
                                <Checkbox checked={selectedIds.includes(id)} onChange={() => handleCheckboxChange(id)} />
                            </div>
                        </IndexTable.Cell>
                        <IndexTable.Cell>
                            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                                <div style={{ width: "50px", height: "50px" }}>
                                    <img
                                        src={imageUrl || placeholderimage}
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
                                    {title}
                                </div>
                            </div>
                        </IndexTable.Cell>
                    </IndexTable.Row>
                )
            )
            : null;

    return (
        <div>
            {isAttachedProductPopupOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-content">
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    Add Products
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
                                            placeholder="Search products"
                                            onChange={handleFormChange}
                                            prefix={<Icon source={SearchIcon} tone="base" />}
                                            autoComplete="off"
                                        />
                                    </div>
                                    <Scrollable shadow style={{ height: "400px" }} focusable>
                                        <IndexTable
                                            itemCount={reels.length}
                                            selectedItemsCount={allResourcesSelected ? "All" : selectedResources.length}
                                            onSelectionChange={handleSelectionChange}
                                            headings={[{ title: "" }, { title: "Produts" }]}
                                            emptyState={<EmptyState />}
                                            selectable={false}
                                            pagination={
                                                (productPagination.totalRecords > productPagination.itemsPerPage || (productPagination?.hasPreviousPage || productPagination?.hasNextPage))
                                                    ? {
                                                        hasNext: productPagination.currentPage < productPagination.totalPage || productPagination?.hasNextPage,
                                                        hasPrevious: productPagination.currentPage > 1 || productPagination?.hasPreviousPage,
                                                        onNext: () => {
                                                            setPageProduct(prevPage => prevPage + 1);
                                                        },
                                                        onPrevious: () => {
                                                            setPageProduct(prevPage => prevPage - 1);
                                                        },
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

export default AttachedProductPop;