#!/usr/bin/env python3
"""
Script to clear all orders from the database.
Run this once to start fresh with your orders data.

Usage:
  python cleanup_orders.py
"""

from sqlalchemy import create_engine, text
from app.config import settings
from app.database import Base
from app.models.order import Order, OrderItem

# Create database engine using settings
engine = create_engine(settings.database_url)

def clear_all_orders():
    """Delete all orders and order items from the database."""
    with engine.connect() as connection:
        # Delete all order_items first (foreign key constraint)
        connection.execute(text("DELETE FROM order_items"))
        print("✓ Deleted all order items")
        
        # Delete all orders
        connection.execute(text("DELETE FROM orders"))
        print("✓ Deleted all orders")
        
        # Commit the transaction
        connection.commit()
        print("\n✅ All orders have been cleared successfully!")

if __name__ == "__main__":
    print("=" * 50)
    print("  Order Cleanup Script")
    print("=" * 50)
    print("\nThis will delete ALL orders from the database.")
    print("This action cannot be undone!\n")
    
    confirm = input("Are you sure? (yes/no): ").strip().lower()
    
    if confirm == "yes":
        try:
            clear_all_orders()
        except Exception as e:
            print(f"\n❌ Error occurred: {e}")
            exit(1)
    else:
        print("❌ Cancelled. No orders were deleted.")
        exit(0)
