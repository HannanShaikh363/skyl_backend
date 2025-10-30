const { STRING } = require("sequelize");

module.exports = (Sequelize, DataTypes) => {
    const walletTransactions = Sequelize.define('wallet_transactions', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        debit: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        credit: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        payment_type: {
            type: DataTypes.ENUM("credit", "debit"),
            allowNull: true,         // allows null values
        },
        balance: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        transaction_type: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        reference: {
            type: DataTypes.STRING(50),
            allowNull: true
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    walletTransactions.associate = (models) => {
        walletTransactions.belongsTo(models.users, {
            foreignKey: "user_id",
            as: "user",
        });
    };
    return walletTransactions;
};